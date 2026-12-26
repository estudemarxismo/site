---
feature: pr-template-accuracy
issue: "N/A — card-only t_1bead44b (refs S2/S9 do parecer markdownlint-site; sem issue dedicada)"
pr: "#139"
range: d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..a960d4ce3f3f18cdf39417321a6feb1b13c6e572e297ec71b96e924699766dfb
head: a960d4ce3f3f18cdf39417321a6feb1b13c6e572e297ec71b96e924699766dfb
reviewed_at: 2026-12-26T02:30:00-03:00
verdict: APROVADO
rounds: 1
risco_efetivo: baixo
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
fechados: []
---

# Review `@sec` — `pr-template-accuracy` (site) — PR #139 — rodada 1 (campo `Accuracy Score 0–100` no template de PR)

- **Card:** `t_8663f71b` (pareceres finais da fila) · **Implementação:** `t_1bead44b` (`@infra`, done) · **Origem:** S2 (rodada 1) e S9 (rodada 2) do parecer `docs/reviews/markdownlint-site-review.md` · **Issue:** sem issue própria (governança `@infra`; `refs S2/S9`) · **PR:** `estudemarxismo/site#139` (`main` ← `ci/pr-template-accuracy-t_1bead44b`)
- **Head congelado:** `a960d4ce3f3f18cdf39417321a6feb1b13c6e572e297ec71b96e924699766dfb` (`ci(pr-template): campo Accuracy Score 0–100 no corpo do PR (t_1bead44b; refs S2/S9)`)
- **Base do PR (merge-base):** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad` (`= baseRefOid` do PR; `origin/main` no veredito = `64e21a52` — a branch **não** foi movida pelo rebase do @infra; `git merge-tree --write-tree origin/main a960d4c` = árvore `e46dfbad`, limpa)
- **Range congelado:** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..a960d4ce3f3f18cdf39417321a6feb1b13c6e572e297ec71b96e924699766dfb` — **1 commit**, **2 arquivos**, +10/−2 (`.github/pull_request_template.md` +9/−2 · `CHANGELOG.md` +1)
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 26/12/2026
- **Veredito:** **`APROVADO`** para o range congelado — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, **1 `[SUGESTÃO]`** nova (S1: corpo do PR afirma que o GATE 2 não é check obrigatório do ruleset — é). Template-only; nada bloqueia.
- **Estado do PR no veredito (26/12/2026 02:30 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=a960d4c`; `gh pr checks 139`: **14 checks = 11 pass · 2 skipping · 1 fail** (`GATE 2 — parecer @sec`, run `51884670703`, evento `pull_request` — anterior ao #125). Após este parecer entrar na `main`, re-disparar o GATE 2 (editar o corpo ⇒ evento `edited` sob `pull_request_target`, ou rerun do run) — o check lê o parecer do ref alvo.

## Resumo executivo

O PR adiciona a subseção `### Accuracy Score` ao `.github/pull_request_template.md` (`:53-60`), dentro de `## Evidência de checks`, com a fórmula do contrato de handoff `@infra` (regra do PO 22/12/2026) e a nota de que vale para o handoff em curso. Fecha a **causa-raiz mecânica** de S2 (rodada 1) e S9 (rodada 2) do `markdownlint-site-review.md`: o template não tinha o campo, então PRs criados pela UI nasciam sem ele. **Template-only:** nenhum workflow/script/runtime muda.

- **Escopo cirúrgico:** 2 arquivos (`.github/pull_request_template.md` +9/−2; `CHANGELOG.md` +1 em `[Unreleased] › Changed`). Sem segredo, sem dependência (`package-lock.json` intacto), sem efeito de runtime/CI.
- **Template verificado no merge preview (`e46dfbad` = `main` `64e21a5` + head):** `npx -y markdownlint-cli2@0.24.2 --no-globs .github/pull_request_template.md` ⇒ **1 file · 0 issues** · exit 0; `npm run lint:md` ⇒ **45 files · 0 issues** · exit 0. (No head isolado, sem o `.markdownlint-cli2.jsonc` que entrou no #143, o CLI com defaults acusa MD013 no template — artefato da base antiga, não do diff.)
- **Herança pela UI não é observável por API** (o GitHub só pré-preenche o corpo pela UI web; PRs criados via API nascem com body vazio — o próprio corpo do #139 documenta o probe #140). O que se verifica é o arquivo no head: `### Accuracy Score` em `:55`, `**Accuracy Score: <0–100>**` em `:60`.
- **Checks no head `a960d4c`:** CI `gh pr checks 139` = **14 = 11 pass · 2 skipping · 1 fail** (`Qualidade & Segurança`, `E2E & A11y` 1/2 e 2/2, `Lighthouse CI (mobile)`, `Semgrep`, `Trivy`, `Gitleaks`, `Escopo (content-only?)` ×2, `Escopo do gate`, `Build & Upload preview` pass; `Content-only`, `Smoke pós-merge` skipping; `GATE 2` fail pré-parecer); Semgrep 1.190.0 baseline `d7a5ea9` = 0 findings; Gitleaks 8.30.1 = 1 commit, no leaks; `npm run lint:md` no preview = 45 files, 0 issues.

## Contrato × card `t_8663f71b` (rodada 1)

| Pede | Verificado no head `a960d4c` | Situação |
| :--- | :--- | :--- |
| Só o campo Accuracy Score no template; sem segredo, sem efeito de runtime | diff = template + CHANGELOG; nenhum workflow/script/dep | OK |
| `pr:`/`head:`/`range:` corretos | pr `#139`; head `a960d4c`; range `d7a5ea9..a960d4c` | OK |
| Checks no head | CI 14 = 11 pass · 2 skipping · 1 fail (GATE 2) | OK |
| Parecer @sec | este documento | OK |

## Escopo do diff (`d7a5ea9..a960d4c`: 1 commit, 2 arquivos, +10/−2)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/pull_request_template.md` | +9/−2 | header: "o GATE 2 lê a linha Closes #N, a tabela de evidência de checks e o Accuracy Score"; nova subseção `### Accuracy Score` (`:53-60`) dentro de `## Evidência de checks` |
| `CHANGELOG.md` | +1 | `[Unreleased] › Changed`: entrada do campo (cita S2/S9 e o contrato de handoff) |

**Escopo cirúrgico:** 2 arquivos, ambos do card `t_1bead44b`. Nenhum workflow, script, dependência ou arquivo de produto.

## Checks determinísticos (rodada 1 — head `a960d4c` / merge preview `e46dfbad`)

Ambiente: host do revisor (Windows 11, Git Bash), `node v26.15.1`, `semgrep 1.190.0`, `gitleaks 8.30.1`. Worktrees descartáveis `wt-site-139` (head `a960d4c`: sem `.markdownlint-cli2.jsonc`, que entrou no #143) e `wt-site-139-merge` (commit sintético da árvore `e46dfbad` = `merge-tree origin/main a960d4c`; `node_modules` = junction do repo canônico; `package-lock.json` blob `50f21fef` idêntico nos três). Trivy: CI do PR.

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Template no merge preview | `npx -y markdownlint-cli2@0.24.2 --no-globs .github/pull_request_template.md` | exit 0 · **1 file · 0 issues** | `e46dfbad` (preview) |
| Lint de Markdown (árvore) | `npm run lint:md` · markdownlint 0.42.2 | exit 0 · **45 files · 0 issues** | `e46dfbad` (preview) |
| Integração com a `main` | `git merge-tree --write-tree 64e21a5 a960d4c` | árvore `e46dfbad` limpa; diff vs `main` = 2 arquivos, +10/−2 | `64e21a5` × `a960d4c` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit d7a5ea9 --json .` · 1.190.0 | exit 0 · **0 findings** (2 arquivos no diff) | `a960d4c` (base `d7a5ea9`) |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=d7a5ea9..a960d4c` · 8.30.1 | exit 0 · **1 commit · ~1,32 KB · no leaks found** | range `d7a5ea9..a960d4c` |
| Testes | CI `Qualidade & Segurança` no head (template-only: nenhum teste é afetado) | PASS (CI) | `a960d4c` |
| CI (`gh pr checks 139`) | todos os checks no head `a960d4c` | **14 = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) **· 1 fail** `GATE 2 — parecer @sec` (run `51884670703`, evento `pull_request`) — esperado pré-parecer | `a960d4c` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` no head | PASS | `a960d4c` |

## Rodadas

### Rodada 1 — 2026-12-26 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 1 `[SUGESTÃO]` nova (S1)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | PR `#139` (corpo) · linha do `GATE 2 — parecer @sec` | A tabela de evidência diz "FAILURE — por design … **Não é check obrigatório do ruleset**". Falso: o ruleset `30040966` (site) exige `GATE 2 — parecer @sec` em `required_status_checks` (`updated_at` 2026-12-24T21:13-03, antes do PR) — é o check obrigatório que bloqueia o merge até este parecer entrar na `main` | `gh api repos/estudemarxismo/site/rulesets/30040966` → required: `Qualidade & Segurança`, `E2E & A11y (shard 1/2)`, `E2E & A11y (shard 2/2)`, `Lighthouse CI (mobile)`, `Gitleaks (secret scan)`, `Semgrep (SAST — fail-on ERROR)`, `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)`, **`GATE 2 — parecer @sec`** | `t_3bf1a4fc` |

## Fechados

| Achado | Commit | Teste / prova |
| :--- | :--- | :--- |
| — | — | `fechados: []` — review de rodada 1 da feature; a causa-raiz que o PR fecha (S2/S9 do parecer `markdownlint-site`) está registrada na rodada 7 daquele parecer |

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | Corpo do PR `#139`: linha do GATE 2 diz que não é check obrigatório do ruleset — é (ruleset `30040966`) | `t_3bf1a4fc` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Mudança é template de PR/CHANGELOG; não coleta nem trata dado pessoal. |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado/armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou analytics novo; o template é texto estático do repo. |
| 4 | Dado de menor | `N/A` | Sem coleta de dado de menor no portal. |
| 5 | Retenção e descarte | `N/A` | Nada persistido. |
| 6 | Direitos do titular | `N/A` | Nenhum titular envolvido. |
| 7 | Fixtures e ambientes não-produção | `OK` | Nenhum dado real no diff; preview de merge sintético no scratch do revisor; sem fixture com dado pessoal. |

## STRIDE

`N/A — risco baixo (triagem sem SIM)`: template de PR + CHANGELOG; nenhum runtime, permissão, segredo, dependência ou contrato cross-repo alterado.

## Referências

- Parecer `docs/reviews/markdownlint-site-review.md` — rodada 1 (S2), rodada 2 (S9) e rodada 7 (estado das pendências)
- PR `estudemarxismo/site#139` (head `a960d4ce3f3f18cdf39417321a6feb1b13c6e572e297ec71b96e924699766dfb`; range `d7a5ea9..a960d4c`) · Issue `estudemarxismo/site#107` (refs) · cards `t_1bead44b` (implementação), `t_8663f71b` (este parecer), `t_3bf1a4fc` (S1)
- Espelho no `cms`: `estudemarxismo/cms` `docs/reviews/pr-template-accuracy-cms-review.md` (PR `estudemarxismo/cms#239`)
