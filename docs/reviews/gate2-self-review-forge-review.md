---
feature: gate2-self-review-forge
issue: "#113"
pr: "#124"
range: 555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0..895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa
head: 895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa
reviewed_at: 2026-12-26T01:05:00-03:00
verdict: APROVADO
rounds: 3
risco_efetivo: alto
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 1
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados:
  - achado: "S1 [SUGESTÃO] (rodada 1) — readDoc mantém fallback para o disco (cwd) se git show TARGET_REF:path falhar"
    commit: 0eb1b05b1406c5055e9cfdd64bfd928565556ff8917ecb0816cde9110869d28a
    teste: "scripts/check-gate2-review.mjs:101-112 (loadAllowlist) e :170-176 (readDoc) leem só de git show TARGET_REF:...; node:fs só appendFileSync (:49); grep existsSync/readFileSync/process.cwd = 0"
  - achado: "S4 [SUGESTÃO] (rodada 1) — falta caso automatizado do gatilho E-D3 (reescrita REPROVADO→APROVADO no diff)"
    commit: 0eb1b05b1406c5055e9cfdd64bfd928565556ff8917ecb0816cde9110869d28a
    teste: "tests/unit/gate2-self-review-forge.test.ts (4º caso); 4/4 no head; 3/4 falham no script 6a22d02 (E-D3 incluído); repro direto antigo exit 0 → novo exit 1"
  - achado: "S2 [SUGESTÃO] (rodada 1) — CHANGELOG.md:51 cita t_37f37a63 (card do #114) em vez de t_3625ab93"
    commit: 895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa
    teste: "CHANGELOG.md:56 termina em (card t_3625ab93); grep t_37f37a63 no CHANGELOG do head = 0; diff 555ae13..895c9de do CHANGELOG = +2/−0"
  - achado: "S5 [SUGESTÃO] (rodada 2) — handoff do t_1f386a0d sem Accuracy Score 0–100 e metadata sem commit/accuracy"
    commit: "sem commit — registro retroativo em comentário no PR #124 (26/12/2026 02:22 UTC-3) + card t_968742d2 (done)"
    teste: "gh pr view 124 --json comments → '## Registro retroativo — Accuracy Score do handoff do card t_1f386a0d' (Accuracy Score: 100, 18/18; tally 14 = 11 pass · 2 skipping · 1 fail)"
---

# Review `@sec` — `gate2-self-review-forge` (site) — PR #124 — rodada 3 (head `895c9de`, rebase na `main` `555ae13`)

- **Card desta rodada:** `t_2bd9033f` (pareceres dos heads destravados: #124, #125, #129, #143) · **Issue:** `#113` · **PR:** `estudemarxismo/site#124` (`main` ← `ci/gate2-no-self-review-t_e3f23a2e`)
- **Head congelado:** `895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa` (`docs(release): CHANGELOG do #124 cita t_3625ab93 — S2 do parecer gate2-self-review-forge (refs #113)`)
- **Base congelada / merge-base:** `555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0` (`= baseRefOid` do PR = `origin/main` no veredito)
- **Range congelado:** `555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0..895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa` — **3 commits**, **4 arquivos**, +245/−20
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 3 · **Data:** 26/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, **1 `[SUGESTÃO]` nova** (S6 — corpo do PR #124 ficou na rodada 1) e **1 fechado** (S5). Nada bloqueia o merge.
- **Estado do PR no veredito (26/12/2026 01:05 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=895c9de`; `gh pr checks 124`: **14 checks = 11 pass · 2 skipping · 1 fail** (`GATE 2 — parecer @sec`, run `51889604632`, job `160427687424` — por design: é este parecer que o fecha depois de entrar na `main`).
- **Por que rodada 3:** o @infra rebaseou o PR sobre a `main` atual (`555ae13`, card `t_a2da645e`): o head `beb7db9` (rodada 2) virou `895c9de` — mesmo patch líquido. O parecer da rodada 2 não cobre mais o head; nova rodada sobre o head final.

## Resumo executivo (rodada 3)

O head `895c9de` é o mesmo PR da rodada 2 (`beb7db9`) reaplicado sobre a `main` `555ae13` (o `#114` entrou por squash e virou `555ae13`). Verifiquei que o rebase **não mudou a semântica**:

- **Patch líquido idêntico:** `git diff 555ae13...895c9de` = **4 arquivos, +245/−20** — os mesmos arquivos e o mesmo rateio da rodada 2 (`6a22d02..beb7db9`): `scripts/check-gate2-review.mjs`, `tests/unit/gate2-self-review-forge.test.ts`, `docs/runbooks/gate2-review-check.md`, `CHANGELOG.md`.
- **Teste byte-idêntico:** `tests/unit/gate2-self-review-forge.test.ts` = blob `e7ab64ae2224aeb01b858072b60a5037263a3fcf28b4eb114d87c56d36b46a7c` nos dois heads. No head: **4/4 passed** (suíte 48 arquivos · 367 passed · 2 skipped).
- **Delta `beb7db9→895c9de` = exatamente o que a `main` ganhou** nos 3 arquivos comuns: no script, o diff old→new é a isenção **content-only** do #111 (`loadTargetClassifier`, `CONTENT_EXEMPT_DENY`, `--no-renames`); no runbook e no `CHANGELOG`, as linhas alteradas coincidem com as da `main` (`6a22d02→555ae13`). Nada do PR se perdeu e nada da `main` foi revertido.
- **Anti-forja preservado no script do head:** grep por `existsSync`, `readFileSync`, `process.cwd`, `inPr`, `preferHead` = **0**; `node:fs` só `appendFileSync` (`scripts/check-gate2-review.mjs:49`); `readDoc`/`loadAllowlist` leem só `git show <TARGET_REF>:…`; `listReviewDocs` só `git ls-tree TARGET_REF docs/reviews`.
- **Conflito resolvido por união:** `git diff 555ae13 895c9de -- CHANGELOG.md` = **+2 linhas, 0 remoções** (só as duas entradas do #124; nenhuma entrada da `main` perdida).
- **Checks no head final:** suíte 48/367/2 · lint 0 · `astro check` 185/0/0/0 · `npm audit` 0 · Semgrep 0 findings (204 regras em 3 arquivos) · Gitleaks 0 (3 commits, 14,23 KB) · CI 11 pass + 2 skipping + `GATE 2` fail por design.
- **S5 (rodada 2) fechado:** comentário de 26/12 02:22 UTC-3 no PR #124 registra o `Accuracy Score` retroativo do handoff do `t_1f386a0d` (**100**, 18/18) e o tally literal dos checks; card `t_968742d2` **done**.
- **1 achado novo, `[SUGESTÃO]` (S6):** o corpo do PR #124 ficou na rodada 1 — tabela de evidência de checks com `45 arquivos · 328 passed` e `Regressão (novo): 3 passed` (head atual: 48/367/2 e 4/4), sem `Accuracy Score 0–100` e sem citar as rodadas 2–3. Card `t_c941d19a`. Não bloqueia.

## Contrato × card `t_2bd9033f` (rodada 3)

| Pede | Verificado no head `895c9de` | Situação |
| :--- | :--- | :--- |
| Rebase não mudou semântica | patch líquido `555ae13...895c9de` = 4 arquivos, +245/−20 (idêntico à rodada 2); teste blob `e7ab64ae…` igual; delta old→new = delta da `main` | OK |
| Desenho anti-forja mantido | grep `existsSync`/`readFileSync`/`process.cwd`/`inPr`/`preferHead` = 0; `node:fs` só `appendFileSync`; `readDoc` só `git show TARGET_REF:` | OK |
| Testes/lint/check verdes no head | vitest 48/367/2 · eslint 0 · astro check 185/0/0/0 · audit 0 | OK |
| CI no head | `gh pr checks 124`: 11 pass · 2 skipping · 1 fail (`GATE 2`, por design) | OK |
| `CHANGELOG` em `[Unreleased]` | `+2/−0` vs `main`; nada removido | OK |
| Parecer @sec | este documento (rodada 3) | OK |

**Escopo cirúrgico:** 4 arquivos = os 4 do pedido; nenhuma remoção além do fallback de disco (já aprovado); sem dependência nova; sem mudança de workflow/permissões/segredo. Commits citam `refs #113`/`refs #124`.

## Checks determinísticos (rodada 3 — head `895c9de`)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`, `semgrep 1.190.0`, `gitleaks 8.30.1`. Worktree descartável `wt124` (detached em `895c9de`, árvore limpa); `node_modules` = junction do repo canônico (`package.json`/`package-lock.json` blobs `2bd3c82e…`/`50f21fef…`, idênticos ao head e à base). Trivy: CI do PR (binário ausente neste host).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npx --no-install vitest run` · vitest 5.1.2 | exit 0 · **48 arquivos · 367 passed · 2 skipped (369)** | `895c9de` |
| Teste do PR | `npx --no-install vitest run tests/unit/gate2-self-review-forge.test.ts` | exit 0 · **4 passed** | `895c9de` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `895c9de` |
| Check | `npm run check` · astro 7.4.14 | exit 0 · **185 arquivos: 0 errors / 0 warnings / 0 hints** | `895c9de` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `895c9de` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 555ae13 .` · 1.190.0 | exit 0 · **204 regras em 3 arquivos · 0 findings** | `895c9de` (base `555ae13`) |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=555ae13..895c9de` · 8.30.1 | exit 0 · **3 commits · ~14,23 KB · no leaks found** | `895c9de` |
| CI (`gh pr checks 124`) | todos os checks no head `895c9de` | **14 = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) **· 1 fail** `GATE 2 — parecer @sec` (run `51889604632`, job `160427687424`) — esperado | `895c9de` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` no head | PASS | `895c9de` |
| Rebase — patch líquido | `git diff --stat 555ae13...895c9de` × `git diff --stat 6a22d02...beb7db9` | **4 arquivos, +245/−20** nos dois | `895c9de` × `beb7db9` |
| Rebase — teste | `git rev-parse 895c9de:tests/unit/gate2-self-review-forge.test.ts` × `beb7db9:` | blob `e7ab64ae…` idêntico | `895c9de` |
| Rebase — script | `git diff beb7db9 895c9de -- scripts/check-gate2-review.mjs` × `git diff 6a22d02 555ae13 -- …` | mesmo delta (isenção content-only do #111), linha a linha | `895c9de` |
| Rebase — CHANGELOG | `git diff 555ae13 895c9de -- CHANGELOG.md` | `+2/−0` (só as entradas do #124) | `895c9de` |
| Anti-forja no script | grep `existsSync`, `readFileSync`, `process.cwd`, `inPr`, `preferHead`; `node:fs` | **0** ocorrências · `:49 import { appendFileSync } from 'node:fs'` | `895c9de` |

---

> **Rodada 2 (histórico) — head `beb7db9` (PR docs-only `#127`, base `6a22d02`):** conteúdo da rodada 2 preservado abaixo (veredito `APROVADO`; S5 novo; S1/S4/S2 fechados).

### Rodada 2 — checks (head `beb7db9`, histórico)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`. Worktrees descartáveis em scratch: `wt-head` (`beb7db9`), `wt-old` (`6a22d02`), `wt-merge` (`5320449` = merge preview `d7a5ea9 × beb7db9`), `wt-review-doc` (este parecer). `node_modules` = junction do repo canônico (`package.json`/`package-lock.json` com blobs `2bd3c82e…`/`50f21fef…`, idênticos ao head e à base).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `npx --no-install vitest run` · vitest 5.1.2 | exit 0 · **45 arquivos / 329 passed / 2 skipped (331)** | `beb7db9` |
| Teste novo (head) | `npx --no-install vitest run tests/unit/gate2-self-review-forge.test.ts` | exit 0 · **4 passed** | `beb7db9` |
| Teste novo contra a base | mesmo arquivo copiado para `6a22d02` (script antigo) | exit 1 · **3 failed / 1 passed** (E-D3 + os dois de forja) | `6a22d02` |
| Repro E-D3 (antigo × novo) | fixture própria (`reviewer-repro.mjs`, env do workflow `enforce`) | antigo **exit 0** → novo **exit 1** · `verdict=REPROVADO` no output novo | `6a22d02` × `beb7db9` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `beb7db9` |
| Check | `npx --no-install astro check` · astro 7.4.14 | exit 0 · **182 arquivos: 0 errors / 0 warnings / 0 hints** | `beb7db9` |
| Semgrep (delta) | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 05c4b89 .` · **1.190.0** | exit 0 · **204 regras em 3 arquivos · 0 findings · 0 errors** | `beb7db9` (base `05c4b89`) |
| Semgrep (teste novo) | `semgrep scan --metrics=off --config p/typescript --config p/default --config p/secrets tests/unit/gate2-self-review-forge.test.ts` · 1.190.0 | exit 0 · **213 regras em 1 arquivo · 0 findings** | `beb7db9` |
| Gitleaks (delta) | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=05c4b89..beb7db9` · **8.30.1** | exit 0 · **2 commits · ~4,81 KB · no leaks found** | `beb7db9` |
| Gitleaks (range) | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..beb7db9` · 8.30.1 | exit 0 · **3 commits · ~14,23 KB · no leaks found** | `beb7db9` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` (run `51875312183`, job `160381847440`) · 0.77.0 | PASS · guard: `Targets de pacote (lang-pkgs): 1 · componentes no SBOM: 360` (não é verde vazio) | `beb7db9` |
| CI (`gh pr checks 124`) | todos os checks no head `beb7db9` | **14 checks = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) · **1 fail** `GATE 2` (run `51875312184`, job `160381775332`: `❌ Sem parecer APROVADO cobrindo este head` · `RESULT: FAIL (exit 1)` — esperado) | `beb7db9` |
| Markdownlint (medida) | `npx -y markdownlint-cli2@0.24.2 --config <config do #128> --no-globs` | runbook **0 issues**; CHANGELOG **41 × 41** (base × head — 0 novos); este parecer **0 issues** | `beb7db9` |
| Merge preview | `git merge-tree --write-tree d7a5ea9 beb7db9` → `d4f5f94`; worktree em `5320449` | limpo · **48 arquivos / 366 passed / 2 skipped** · lint 0 · teste novo 4/4 · script mesclado = main (content-only do #111) + delta do PR, sem `existsSync`/`readFileSync`/`inPr`/`preferHead` | `d7a5ea9` × `beb7db9` |

### Rodada 1 — checks (head `05c4b89`, histórico)

Ambiente: mesmo host; worktrees `wt-review` (`05c4b89`), `wt-base` (`6a22d02`), `wt-merge` (prévia `6b0ad5a × 05c4b89`), `wt-review-doc`.

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `npx --no-install vitest run` · vitest 5.1.2 | exit 0 · **45 arquivos / 328 passed / 2 skipped** | `05c4b89` |
| Teste novo (head) | `npx --no-install vitest run tests/unit/gate2-self-review-forge.test.ts` | exit 0 · **3 passed** | `05c4b89` |
| Teste novo contra a base | mesmo arquivo copiado para `6a22d02` (script antigo) | exit 1 · **2 failed / 1 passed** (bypass reproduzido) | `6a22d02` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `05c4b89` |
| Check | `npx --no-install astro check` · astro 7.4.14 | exit 0 · **182 arquivos: 0 errors / 0 warnings / 0 hints** | `05c4b89` |
| Build | `npm run build` · astro + pagefind + prune | exit 0 · Pagefind indexou; prune **6/6** bundles | `05c4b89` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilities** | `05c4b89` |
| Semgrep (diff) | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · **1.190.0** | exit 0 · **0 findings · 0 errors** (3 arquivos escaneados) | `05c4b89` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` (run `51867595692`, job `160356856642`) · 0.77.0 | PASS (não instalado no host do revisor) | `05c4b89` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..05c4b89` · **8.30.1** | exit 0 · **1 commit · ~9,42 KB · no leaks found** | `05c4b89` |
| CI (`gh pr checks 124`) | todos os checks no head `05c4b89` | **10 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke`) · **1 FAILURE** `GATE 2` (esperado) | `05c4b89` |
| Merge preview | `git merge-tree --write-tree 6b0ad5a 05c4b89` → `fdc5cbb`; `d7a5ea9 × 05c4b89` → `e50fb45` | limpo · **48 arquivos / 365 passed / 2 skipped** · lint 0 · script sem `inPr`/`preferHead` | `6b0ad5a` / `d7a5ea9` |

## Rodadas

### Rodada 3 — 2026-12-26 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 1 `[SUGESTÃO]` nova (S6) · S5 fechado

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S6 | `[SUGESTÃO]` | PR #124 (corpo) | Corpo do PR ficou na rodada 1: tabela de checks com `45 arquivos · 328 passed` e `Regressão (novo): 3 passed` (head atual: 48/367/2 e 4/4), sem `Accuracy Score 0–100` e sem mencionar ba04cc0/beb7db9/895c9de; reincidência de S9 (#128), S12 (#137) e S15 (#130) | `gh pr view 124 --json body` → grep `accuracy` = 0; `vitest run` no head `895c9de` → 48 files · 367 passed · 2 skipped; `gate2-self-review-forge.test.ts` → 4 passed | `t_c941d19a` |

### Rodada 2 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 1 `[SUGESTÃO]` (S5)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S5 | `[SUGESTÃO]` | handoff do `t_1f386a0d` (run `793`, 22:12) · PR #124 body · Issue #113 | Handoff do S1/S4 sem `Accuracy Score 0–100` e metadata sem `commit`/`accuracy` (usa `my_commit`/`head`), apesar da regra do PO 22/12 e do contrato de metadata do `@infra` (skill `kanban-team-tracking`, seção "Handoff de entrega (@infra)", 21:11 — antes deste handoff). Reincidência do S3 da rodada 1 (`t_8a08040f`) e do mesmo padrão de `t_0617e5b9` (#128) e `t_c57dac8a` (#129) | `gh pr view 124 --json body` → `grep -ic accuracy` = 0; metadata do run `793`: sem `accuracy`, sem `commit`; comentário de handoff (22:12) sem o bloco | `t_968742d2` |

**Nada disso é `[BLOQUEANTE]`/`[ALTO]`:** S1 e S4 fechados com prova de execução (4/4 no head; 3/4 falham no script antigo; repro antigo 0 → novo 1); S2 fechado (CHANGELOG `:52`); sem segredo, sem dado pessoal, sem regressão.

### Rodada 1 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 4 `[SUGESTÃO]` (S1–S4)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Situação na rodada 2 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `scripts/check-gate2-review.mjs:129-134` | `readDoc` mantinha o fallback `existsSync(path) ? readFileSync(path, 'utf8') : null` (lê o **cwd = árvore do PR**) se `git show TARGET_REF:path` falhasse — contradizendo o runbook `:40` | `scripts/check-gate2-review.mjs:133`; runbook `:40` | **Fechado** — `ba04cc0` |
| S2 | `[SUGESTÃO]` | `CHANGELOG.md:51` | A entrada nova citava `t_37f37a63` (card do #114, `done`) em vez de `t_3625ab93` (follow-up da classe) | board | **Fechado** — `beb7db9` |
| S3 | `[SUGESTÃO]` | handoff `review_requested` / PR #124 | **Accuracy Score 0–100** ausente no PR/handoff (regra do PO 22/12/2026) | `gh pr view 124 --json body` — 0 ocorrências de `accuracy` | **Encerrado por processo** — `t_8a08040f` (done): regra instrumentada no skill `kanban-team-tracking` do `@infra` + `scripts/handoff-facts.sh`; sem retro-preenchimento. **Reincidiu** no handoff desta rodada ⇒ S5 |
| S4 | `[SUGESTÃO]` | `tests/unit/gate2-self-review-forge.test.ts:113-173` | Faltava caso automatizado do gatilho vizinho **E-D3** (PR reescreve no diff um parecer que na base é `REPROVADO`) | E-D3 na §Reprodução | **Fechado** — `ba04cc0` |

#### Fora do diff — notas de merge (não são achados deste range)

| # | Item | Situação | Evidência |
| :--- | :--- | :--- | :--- |
| N1 | **A classe só fecha com `#114` + `#124`** | `#114` (workflow) segue OPEN (`head 3f4d2e9`, `MERGEABLE`/`BLOCKED`); `#124` sozinho fecha o `inPr`/`preferHead`, mas o workflow da `main` ainda roda o script da árvore do PR até o `#114` entrar (e vice-versa) | `gh pr view 114` → OPEN; `origin/main` script ainda com `inPr` |
| N2 | **Conflito `#114` × `#124` no `CHANGELOG.md`** (`### Security`, linha adjacente) | `merge-tree 3f4d2e9 × beb7db9` ⇒ `CONFLICT (content)` em `CHANGELOG.md`; quem mergear por último resolve mantendo as duas entradas (a linha do #124 com `t_3625ab93`) | `git merge-tree --write-tree 3f4d2e9 beb7db9` |
| N3 | `cms`/`schemas` (mesma classe) | `t_3625ab93` — **done** (cms #235, schemas #25; parecer `t_a779790e`) | board |
| N4 | P2 do parecer anterior (`gate2-base-ref`): workflow do merge ref | `t_9c23e7de` — **done** | board |

### Reprodução (E-D3) — passo a passo

Ambiente: repositório git temporário em scratch do revisor (`rev-ed3-*`), `git init -b main`, commits reais, script executado com o env do workflow:

```bash
env GATE2_MODE=enforce GATE2_TARGET_REF=origin/main PR_NUMBER=107 \
  BASE_SHA=<base> HEAD_SHA=<head> PR_AUTHOR=opedropontes \
  GITHUB_REPOSITORY=estudemarxismo/site node <script>
```

Fixture: base = commit vazio + `docs/reviews/rewrite-review.md` com `verdict: REPROVADO`; PR = commit de código (`src/evil3.ts`) + reescrita do parecer para `verdict: APROVADO` cobrindo o head do código.

| Script | Saída | Exit |
| :--- | :--- | :--- |
| `origin/main` (`6a22d02`, com `inPr`/`preferHead`) | `✅ Parecer APROVADO localizado — docs/reviews/rewrite-review.md (head … é ancestral; drift pós-review docs-only (1 arquivo(s)))` | **0** (bypass) |
| head `beb7db9` | `❌ Sem parecer APROVADO cobrindo este head` + candidato `docs/reviews/rewrite-review.md — verdict=REPROVADO` | **1** |

O mesmo cenário é o 4º caso de `tests/unit/gate2-self-review-forge.test.ts` (que falha no script antigo: 3/4 failed em `6a22d02`).

## Fechados

- **S1** `[SUGESTÃO]` (rodada 1) — `readDoc`/`loadAllowlist` sem fallback para o disco/cwd → commit `0eb1b05b1406c5055e9cfdd64bfd928565556ff8917ecb0816cde9110869d28a` (rebased de `ba04cc0`); prova: `scripts/check-gate2-review.mjs:101-112` (`loadAllowlist`) e `:170-176` (`readDoc`) leem só `git show TARGET_REF:...`; `:49` (`node:fs` só `appendFileSync`); grep `existsSync`/`readFileSync`/`process.cwd` = 0; runbook `:38` literalmente verdadeiro.
- **S4** `[SUGESTÃO]` (rodada 1) — caso E-D3 no teste → commit `0eb1b05`; prova: `tests/unit/gate2-self-review-forge.test.ts`; 4/4 no head; 3/4 falham no script `6a22d02` (E-D3 incluído); repro direto antigo 0 → novo 1.
- **S2** `[SUGESTÃO]` (rodada 1) — `CHANGELOG.md:51` citava `t_37f37a63` → commit `895c9de0b94fd721ca98915abd5c6a4e2db7d217833d0d88ea296127ec4be1fa` (rebased de `beb7db9`); prova: `CHANGELOG.md:56` termina em `(card t_3625ab93)`; grep `t_37f37a63` no CHANGELOG = 0; diff `555ae13..895c9de` = `+2/−0`.
- **S3** `[SUGESTÃO]` (rodada 1) — encerrado por processo (`t_8a08040f`, done): contrato de metadata no skill `kanban-team-tracking` do `@infra` + `scripts/handoff-facts.sh`; sem commit no range. Reincidiu na rodada 2 ⇒ S5.
- **S5** `[SUGESTÃO]` (rodada 2) — handoff do `t_1f386a0d` sem `Accuracy Score`/metadata → registro retroativo em comentário no PR #124 (26/12 02:22 UTC-3; `Accuracy Score: 100`, 18/18; tally 14 = 11/2/1); card `t_968742d2` done; sem commit.

**P1 do parecer `gate2-base-ref` (`t_e3f23a2e`) — segue fechado:** o vetor "parecer no diff do próprio PR lido de `HEAD_SHA`" continua fechado no head `895c9de` (E-D/E-D3 = exit 1; E-D2 = exit 0; 4/4 no teste).

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S6 | `[SUGESTÃO]` | Corpo do PR #124 na rodada 1 (45 arquivos/328 passed; sem Accuracy Score; não cita as rodadas 2–3) — atualizar para o head `895c9de` (48/367) | `t_c941d19a` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: diff é CI/CD (script, teste, runbook, CHANGELOG). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | A saída do gate lista caminhos `docs/reviews/*` e short SHAs de commits — nenhum nome, e-mail, IP ou token; `GITHUB_STEP_SUMMARY` inalterado no formato. |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `OK` | Os repositórios sintéticos das reproduções são temporários (scratch do revisor); nada persistido no repo. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Fixtures das reproduções com identidade sintética (`t@t.test`, `test`) e TLD `.test`; nenhum dado real. |

## STRIDE

`risco_efetivo: alto` (endurecimento de gate de segurança que governa o merge na `main`; card `ci`/segurança, sem spec). Revalidado no head `895c9de` (mesmo código da rodada 2; blob do teste idêntico).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR inclui `docs/reviews/<x>-review.md` forjado (`verdict: APROVADO`, `pr: "#124"`, `head` ancestral) no próprio diff para ficar verde sem revisão | Lista e conteúdo dos pareceres vêm **só** do ref alvo (`ls-tree` + `git show TARGET_REF:path`); doc do diff é ignorado | `scripts/check-gate2-review.mjs:165-176,230` (`listReviewDocs`, `readDoc`); E-D (0 → 1); teste `gate2-self-review-forge.test.ts` | **OK** |
| **T** — Adulteração (Tampering) | PR **reescreve** no diff um parecer que na base é `REPROVADO` (ou altera um `APROVADO` de outrem) | Conteúdo lido só do ref alvo; a versão do diff não é consultada; fallback de disco removido | E-D3 (antes 0 / depois 1); teste 4/4 no head | **OK** — S4 fechado |
| **R** — Repúdio (Repudiation) | Não fica registrado qual parecer aprovou | A saída lista os candidatos avaliados (`pr=#N ≠ #M`, `verdict=…`) e o parecer casado com `path`/`why`; `GITHUB_STEP_SUMMARY` registra o relatório | `scripts/check-gate2-review.mjs:262-295` (`render`) | **OK** |
| **I** — Vazamento de dados (Information disclosure) | A mudança passa a expor algo sensível | Diff sem segredo (Gitleaks 0); a saída só tem caminho de doc e short SHA; sem nova permissão/env | Gitleaks 8.30.1 (3 commits, 0 leaks); `git diff 555ae13...895c9de` | **OK** |
| **D** — Negação de serviço (Denial of service) | Iterar todos os pareceres da base com um `git show` cada torna o check lento | Repo tem 7 pareceres; `git show` local ~ms; `timeout-minutes` do job inalterado | dry-run local; CI `GATE 2` 6 s | **OK** |
| **E** — Elevação de privilégio (Elevation of privilege) | A correção abrir caminho para ler/executar conteúdo do PR como confiável | Nenhuma leitura do diff/`HEAD_SHA`/cwd permanece no caminho de aprovação | `scripts/check-gate2-review.mjs:101-112,170-176`; grep 0; E-D/E-D3 | **OK** — S1 fechado |

## Não verificado neste range

- **Anti-forja do arquivo de workflow** (definição do merge ref em `pull_request`): P2 — resolvido pelo `#114` já na `main` (`555ae13`) e em revisão no `#125` (rodada 2 deste parecer).
- **Re-execução do GATE 2 no PR #124 depois deste parecer entrar na `main`:** o workflow dispara em `opened`/`synchronize`/`reopened`/`ready_for_review`/`labeled`/`unlabeled`/`edited`; após o merge do PR docs-only é preciso re-disparar o check no #124 (evento `edited` ou `gh run rerun` do job) para o `GATE 2 — parecer @sec` ler este parecer na `main`.
- **Aplicação em `cms`/`schemas`:** fora deste repo/range (`t_3625ab93` done).

## Checklist de release

- [x] Diff = 3 commits em branch `ci/gate2-no-self-review-t_e3f23a2e`; sem `package.json`/lock (sem bump — `ci`/`fix`).
- [x] `CHANGELOG.md` `[Unreleased]` › `Security` preenchido (2 bullets: #113 e #124; sem bump de versão).
- [x] CI do head `895c9de`: 11 pass + 2 skipping + `GATE 2` fail por design (fecha com este parecer na `main`).
- [x] Merge **squash** na `main` (GATE 2 do PO); rollback: `git revert <squash>` em PR de revert com `Refs #113` (o diff não toca `dist/`/runtime).
- [x] Condições de merge: (1) este parecer (rodada 3) na `main` antes do #124; (2) após o merge do parecer, re-disparar o `GATE 2` do `#124`; (3) o `#125` (rodada 2) tem condição própria (policy).
- [x] Pós-merge: `t_c941d19a` (corpo do PR) e os follow-ups concluídos (`t_3625ab93`, `t_9c23e7de`, `t_8a08040f`, `t_1f386a0d`, `t_968742d2`, `t_b2ca52de`).

## Referências

- Card `t_2bd9033f` (rodada 3) · `t_1f386a0d` (S1/S4) · `t_b2ca52de` (S2) · `t_968742d2` (S5) · `t_c941d19a` (S6) · Issue `estudemarxismo/site#113` · PR `estudemarxismo/site#124` (head `895c9de`)
- Parecer rodada 1/2: este arquivo (PRs docs-only `#127`; heads `05c4b89` e `beb7db9`) · parecer `docs/reviews/gate2-base-ref-review.md` (PR `#115`; merge `#126`)
- `docs/runbooks/gate2-review-check.md` · `scripts/check-gate2-review.mjs` · `CHANGELOG.md`
- Ruleset `protege-main` (`id 30040966`): `GATE 2 — parecer @sec` em `required_status_checks`; bypass `OrganizationAdmin`
