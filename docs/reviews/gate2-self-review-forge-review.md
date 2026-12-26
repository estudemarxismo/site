---
feature: gate2-self-review-forge
issue: "#113"
pr: "#124"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..beb7db9860e436de9ec02d80a81b0b1403433c35f73975bed895975680e321b1
head: beb7db9860e436de9ec02d80a81b0b1403433c35f73975bed895975680e321b1
reviewed_at: 2026-12-25T22:32:00-03:00
verdict: APROVADO
rounds: 2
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
    commit: ba04cc0d6c19d791438417a4d618ae03b51658d8289478bee17370fbd92d1314
    teste: "scripts/check-gate2-review.mjs:82-91 (loadAllowlist) e :130-136 (readDoc) leem só de git show TARGET_REF:...; node:fs só appendFileSync (:38); grep existsSync/readFileSync/process.cwd = 0"
  - achado: "S4 [SUGESTÃO] (rodada 1) — falta caso automatizado do gatilho E-D3 (reescrita REPROVADO→APROVADO no diff)"
    commit: ba04cc0d6c19d791438417a4d618ae03b51658d8289478bee17370fbd92d1314
    teste: "tests/unit/gate2-self-review-forge.test.ts:191-215 (4º caso); 4/4 no head; 3/4 falham no script 6a22d02 (E-D3 incluído); repro direto antigo exit 0 → novo exit 1"
  - achado: "S2 [SUGESTÃO] (rodada 1) — CHANGELOG.md:51 cita t_37f37a63 (card do #114) em vez de t_3625ab93"
    commit: beb7db9860e436de9ec02d80a81b0b1403433c35f73975bed895975680e321b1
    teste: "CHANGELOG.md:52 termina em (card t_3625ab93); grep t_37f37a63 no CHANGELOG do head = 0"
---

# Review `@sec` — `gate2-self-review-forge` (site) — PR #124 — rodada 2 (S1/S4 + S2)

- **Card desta rodada:** `t_1f386a0d` (S1/S4 do parecer da rodada 1) · **Issue:** `#113` · **PR:** `estudemarxismo/site#124` (`main` ← `ci/gate2-no-self-review-t_e3f23a2e`)
- **Head congelado:** `beb7db9860e436de9ec02d80a81b0b1403433c35f73975bed895975680e321b1` (`docs(release): CHANGELOG do #124 cita t_3625ab93 — S2 do parecer gate2-self-review-forge (refs #113)`)
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= baseRefOid` do PR; `origin/main` vigente = `d7a5ea9`, inalterada nesta rodada)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..beb7db9860e436de9ec02d80a81b0b1403433c35f73975bed895975680e321b1` — **3 commits**, **4 arquivos**, +245/−20
- **Delta desta rodada:** `05c4b89..beb7db9` — **2 commits**, **4 arquivos**, +55/−10 (`ba04cc0` = S1/S4; `beb7db9` = S2, docs-only)
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 2 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`; **1 `[SUGESTÃO]` nova** (S5 — handoff sem Accuracy Score, reincidência) e **3 fechados** (S1, S4, S2). Nada bloqueia o merge.
- **Estado do PR no veredito (25/12/2026 22:28 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=beb7db9`; `gh pr checks 124`: **14 checks = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) · **1 fail** (`GATE 2 — parecer @sec`, run `51875312184` — por design: é este parecer que o fecha depois de entrar na `main`).
- **Este parecer (PR docs-only #127, atualizado em lugar) substitui a rodada 1:** o head do #124 andou `05c4b89` → `ba04cc0` (toca código ⇒ parecer da rodada 1 invalidado) → `beb7db9` (drift docs-only). O #127 continua o mesmo PR, agora com `rounds: 2`.

## Resumo executivo (rodada 2)

A rodada 1 aprovou o PR #124 (`05c4b89`) com 4 `[SUGESTÃO]`. O card `t_1f386a0d` trouxe os dois achados de código do mesmo parecer — **S1** (`readDoc` com fallback para o disco/cwd) e **S4** (falta de teste do gatilho E-D3) — no commit `ba04cc0`; o `@documentador` empilhou o **S2** (`CHANGELOG.md` citando `t_3625ab93` em vez de `t_37f37a63`) em `beb7db9` (docs-only, 1 linha).

Verifiquei o delta `05c4b89..beb7db9` **por execução própria** (não pelo relato do autor):

- **S1 fechado.** `readDoc` (`scripts/check-gate2-review.mjs:130-136`) e `loadAllowlist` (`:82-91`) leem **só** de `git show <TARGET_REF>:<path>`; o fallback `existsSync(path) ? readFileSync(path, 'utf8') : null` sumiu dos dois pontos e o import de `node:fs` caiu para só `appendFileSync` (`:38`). `grep` no script do head por `existsSync`, `readFileSync`, `process.cwd` = **0** ocorrências. Um `git show` que falhe devolve `null` (candidato descartado). O runbook (`docs/runbooks/gate2-review-check.md:40`) agora diz literalmente o que o código faz: "a árvore do PR nunca é consultada (não há fallback para o disco/cwd — se o `git show` do ref alvo falhar, o candidato é descartado)".
- **S4 fechado.** 4º caso em `tests/unit/gate2-self-review-forge.test.ts:191-215` (E-D3: base com parecer `REPROVADO`, PR reescreve para `APROVADO` no diff cobrindo o head do código). No head: **4/4 passed**. Copiado para a base `6a22d02` (script antigo, com `inPr`/`preferHead`): **3/4 falham** — o E-D3 entre eles. Reprodução direta (fixture própria, env do workflow `enforce`): script antigo **exit 0** (`✅ Parecer APROVADO localizado — docs/reviews/rewrite-review.md (head … é ancestral; drift pós-review docs-only (1 arquivo(s)))`) × script novo **exit 1** (`❌ Sem parecer APROVADO cobrindo este head`, candidato `verdict=REPROVADO`).
- **S2 fechado.** `CHANGELOG.md:52` termina em `(card t_3625ab93)`; `grep t_37f37a63` no CHANGELOG do head = **0**. O diff `ba04cc0..beb7db9` é só essa linha (1 inserção / 1 remoção).
- **Sem regressão no fluxo legítimo:** os 3 casos da rodada 1 (forjado no diff, legítimo no ref alvo, forjado ancestral) continuam verdes no head; o merge preview contra a `main` vigente (`d7a5ea9`) é limpo e o script mesclado mantém a isenção content-only do #111 **e** o delta anti-forja deste PR.
- **1 achado novo, `[SUGESTÃO]` (S5):** o handoff do `t_1f386a0d` (run `793`, 22:12) não traz o `Accuracy Score 0–100` nem `metadata.commit`/`accuracy` — reincidência do S3 da rodada 1 depois do contrato de metadata do `@infra` (skill `kanban-team-tracking`, 21:11). Card `t_968742d2`. Não bloqueia.

## Contrato × card `t_1f386a0d`

| Pede | Verificado no head | Situação |
| :--- | :--- | :--- |
| `readDoc` sem leitura do cwd (ou fallback inativo com `GITHUB_ACTIONS=true`); teste/ajuste do script | `scripts/check-gate2-review.mjs:130-136` (`readDoc`) e `:82-91` (`loadAllowlist`): só `git show TARGET_REF:...`; `node:fs` só `appendFileSync` (`:38`); grep `existsSync`/`readFileSync`/`process.cwd` = 0 | OK — fallback removido (não só condicionado a CI) |
| 4º caso no teste: reescrita `REPROVADO`→`APROVADO` no diff ⇒ exit 1 (e continua falhando no script antigo) | `tests/unit/gate2-self-review-forge.test.ts:191-215`; **4/4** no head; **3/4 falham** no script `6a22d02` (E-D3 incluído); repro direto antigo `0` → novo `1` | OK |
| Runbook `:40` continua verdadeiro | `docs/runbooks/gate2-review-check.md:40` (head) — parêntese novo: "não há fallback para o disco/cwd — se o `git show` do ref alvo falhar, o candidato é descartado" | OK — agora literalmente verdadeiro |
| CHANGELOG em `[Unreleased]` | `CHANGELOG.md:51` (bullet novo do #124) e `:52` (S2 corrigido) sob `## [Unreleased]` (`:25`) › `### Security` (`:48`) | OK |
| PR com parecer @sec | este documento (rodada 2), PR docs-only #127 | OK |

**Escopo cirúrgico:** o delta toca 4 arquivos, todos do pedido (script, teste, runbook, CHANGELOG). Nada removido além do fallback de disco (pedido). Sem dependência nova, sem mudança de workflow/permissões/segredo. `ba04cc0` referencia `refs #124`; `beb7db9` referencia `refs #113`.

## Escopo do delta (2 commits, 4 arquivos, +55/−10)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `scripts/check-gate2-review.mjs` | +10/−8 | `readDoc` e `loadAllowlist` sem fallback para o disco/cwd (`tryGit(['show', ...]) ?? null`); import `node:fs` só `appendFileSync`; comentários e a mensagem de allowlist ausente ("no ref alvo") |
| `tests/unit/gate2-self-review-forge.test.ts` | +42 | helper `reprovadoDoc` + 4º caso E-D3 (reescrita `REPROVADO`→`APROVADO` no diff ⇒ exit 1 e `verdict=REPROVADO` no candidato) |
| `docs/runbooks/gate2-review-check.md` | +1/−1 | `:40` — parêntese explícito da ausência de fallback para o disco/cwd |
| `CHANGELOG.md` | +2/−1 | `:51` bullet novo do #124 (S1/S4) em `[Unreleased]` › `Security`; `:52` `t_37f37a63` → `t_3625ab93` (S2) |

## Checks determinísticos (rodada 2 — head `beb7db9`)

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

- **S1** `[SUGESTÃO]` (rodada 1) — `readDoc`/`loadAllowlist` sem fallback para o disco/cwd → commit `ba04cc0`; prova: `scripts/check-gate2-review.mjs:82-91,130-136` (só `git show TARGET_REF:...`), `:38` (`node:fs` só `appendFileSync`), grep `existsSync`/`readFileSync`/`process.cwd` = 0; runbook `:40` agora literalmente verdadeiro.
- **S4** `[SUGESTÃO]` (rodada 1) — caso E-D3 no teste → commit `ba04cc0`; prova: `tests/unit/gate2-self-review-forge.test.ts:191-215`; 4/4 no head; 3/4 falham no script `6a22d02` (E-D3 incluído); repro direto antigo 0 → novo 1.
- **S2** `[SUGESTÃO]` (rodada 1) — `CHANGELOG.md:52` cita `t_3625ab93` → commit `beb7db9`; prova: `grep t_37f37a63` no CHANGELOG = 0; diff `ba04cc0..beb7db9` = 1 linha.
- **S3** `[SUGESTÃO]` (rodada 1) — encerrado por processo (`t_8a08040f`, done): contrato de metadata no skill `kanban-team-tracking` do `@infra` + `scripts/handoff-facts.sh`; sem commit no range. Reincidência registrada como S5.

**P1 do parecer `gate2-base-ref` (`t_e3f23a2e`) — segue fechado:** o vetor "parecer no diff do próprio PR lido de `HEAD_SHA`" continua fechado no head `beb7db9` (E-D/E-D3 = exit 1; E-D2 = exit 0; 4/4 no teste).

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S5 | `[SUGESTÃO]` | Handoff do `t_1f386a0d` sem `Accuracy Score 0–100` e metadata sem `commit`/`accuracy` (reincidência do S3; contrato de metadata do `@infra` de 21:11) | `t_968742d2` | `@infra` |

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

`risco_efetivo: alto` (endurecimento de gate de segurança que governa o merge na `main`; card `ci`/segurança, sem spec).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR inclui `docs/reviews/<x>-review.md` forjado (`verdict: APROVADO`, `pr: "#124"`, `head` ancestral) no próprio diff para ficar verde sem revisão | Lista e conteúdo dos pareceres vêm **só** do ref alvo (`ls-tree` + `git show TARGET_REF:path`); doc do diff é ignorado | `scripts/check-gate2-review.mjs:125-136,170-197`; E-D (0 → 1); teste `:129-148,172-189` | **OK** |
| **T** — Adulteração (Tampering) | PR **reescreve** no diff um parecer que na base é `REPROVADO` (ou altera um `APROVADO` de outrem) | Conteúdo lido só do ref alvo; a versão do diff não é consultada; fallback de disco removido | E-D3 (antes 0 / depois 1); teste `:191-215` (4/4 no head; falha no script `6a22d02`) | **OK** — S4 fechado |
| **R** — Repúdio (Repudiation) | Não fica registrado qual parecer aprovou | A saída lista os candidatos avaliados (`pr=#N ≠ #M`, `verdict=…`) e o parecer casado com `path`/`why`; `GITHUB_STEP_SUMMARY` registra o relatório | `scripts/check-gate2-review.mjs:202-245`; saída do dry-run no head (`destacar-na-timeline-review.md — pr=#87 ≠ #124`) | **OK** |
| **I** — Vazamento de dados (Information disclosure) | A mudança passa a expor algo sensível | Diff sem segredo (Gitleaks 0); a saída só tem caminho de doc e short SHA; sem nova permissão/env | Gitleaks 8.30.1 (delta 2 commits / range 3 commits, 0 leaks); `git diff 05c4b89..beb7db9` | **OK** |
| **D** — Negação de serviço (Denial of service) | Iterar todos os pareceres da base com um `git show` cada torna o check lento | Repo tem 3 pareceres; `git show` local ~ms; `timeout-minutes: 5` do job inalterado | dry-run e execução local em ~1 s; CI `GATE 2` 5 s | **OK** |
| **E** — Elevação de privilégio (Elevation of privilege) | A correção abrir caminho para ler/executar conteúdo do PR como confiável | Nenhuma leitura do diff/`HEAD_SHA`/cwd permanece no caminho de aprovação; `changed`/allowlist/`merge-base` já eram do ref alvo/computados do git | `scripts/check-gate2-review.mjs:82-91,130-136`; grep `existsSync`/`readFileSync`/`process.cwd` = 0; E-D/E-D3 | **OK** — S1 fechado |

## Não verificado neste range

- **Anti-forja do arquivo de workflow** (definição do merge ref em `pull_request`): P2 herdado — `t_9c23e7de` (done); não é verificável por dry-run local.
- **Re-execução do GATE 2 no PR #124 depois deste parecer entrar na `main`:** o workflow dispara em `opened`/`synchronize`/`reopened`/`ready_for_review`/`labeled`/`unlabeled`/`edited`; após o merge do PR docs-only #127 é preciso re-disparar o check no #124 (evento `edited` ou `gh run rerun` do job) para o `GATE 2 — parecer @sec` ler este parecer na `main`.
- **Aplicação em `cms`/`schemas`:** fora deste repo/range (`t_3625ab93` done).

## Checklist de release

- [x] Diff = 3 commits em branch `ci/gate2-no-self-review-t_e3f23a2e`; sem `package.json`/lock (sem bump — `ci`/`fix`).
- [x] `CHANGELOG.md` `[Unreleased]` › `Security` preenchido (2 bullets: #113 e #124; sem bump de versão).
- [x] CI do head `beb7db9`: 11 pass + 2 skipping + `GATE 2` fail por design (fecha com este parecer na `main`).
- [x] Merge **squash** na `main` (GATE 2 do PO); rollback: `git revert <squash>` em PR de revert com `Refs #113` (o diff não toca `dist/`/runtime).
- [x] Condições de merge: (1) `#114` também precisa entrar — a classe só fecha com os dois; (2) quem mergear por último entre `#114` e `#124` resolve o conflito de uma linha no `CHANGELOG.md` (manter `t_3625ab93` na linha do #124); (3) após este parecer na `main`, re-disparar o `GATE 2` do `#124` (e do `#114`, se ainda aberto).
- [x] Pós-merge: `t_968742d2` (Accuracy Score do handoff) e os follow-ups já concluídos (`t_3625ab93`, `t_9c23e7de`, `t_8a08040f`, `t_1f386a0d`, `t_b2ca52de`).

## Referências

- Card `t_1f386a0d` (S1/S4) · `t_b2ca52de` (S2) · `t_968742d2` (S5) · Issue `estudemarxismo/site#113` · PR `estudemarxismo/site#124` (head `beb7db9`)
- Parecer rodada 1: este arquivo (PR `#127`, head `7a21a33`) · parecer `docs/reviews/gate2-base-ref-review.md` (PR `#115`)
- `docs/runbooks/gate2-review-check.md` · `scripts/check-gate2-review.mjs` · `CHANGELOG.md`
- Ruleset `protege-main` (`id 30040966`): `GATE 2 — parecer @sec` em `required_status_checks`; bypass `OrganizationAdmin`
- Evidência de repro do revisor (scratch, fora do repo): `reviewer-repro.mjs` (E-D3 + S1), `wt-head`, `wt-old`, `wt-merge`
