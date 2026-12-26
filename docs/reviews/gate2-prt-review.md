---
feature: gate2-prt
issue: "#113"
pr: "#125"
range: 555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0..7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7
head: 7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7
reviewed_at: 2026-12-26T01:05:00-03:00
verdict: APROVADO
rounds: 2
risco_efetivo: alto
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
  - achado: "A1 [ALTO] (rodada 1) — pull_request_target sem Actions event policy em repo público (bloqueado por padrão desde 02/12/2026): o run morre em startup_failure, o contexto GATE 2 não é publicado e todo PR fica BLOCKED"
    commit: 7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7
    teste: "docs/runbooks/gate2-review-check.md §Gatilho pull_request_target (blockquote da policy) e §Limites conhecidos; CHANGELOG.md [Unreleased] › Security (bullets da policy 02/12/2026 + do gatilho); criação da policy = pré-requisito operacional do merge (t_3cc579d0, @maestro) — conferir gh api repos/estudemarxismo/site/actions/policies antes do merge; verificação ponta-a-ponta pós-merge = t_2b76109d"
  - achado: "A2 [SUGESTÃO] (rodada 1) — runbook afirmava que a correção do passo 'já foi replicada (cms#234, schemas#24)' com os dois PRs OPEN"
    commit: 7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7
    teste: "docs/runbooks/gate2-review-check.md §Limites conhecidos › 'Mesma classe nos irmãos' passa a dizer 'em revisão nos PRs cms#234 / schemas#24 (ambos OPEN: cms#234 DIRTY, schemas#24 BLOCKED — ainda não estão nos repos)'"
---

# Review `@sec` — `gate2-prt` (site) — PR #125 — rodada 2 (A1 por pré-requisito operacional; head `7deee77`)

- **Card:** `t_2bd9033f` (rodada 2 do parecer sobre os heads destravados) · **Card de implementação:** `t_9c23e7de` · **Issue:** `#113` · **PR:** `estudemarxismo/site#125` (`main` ← `ci/gate2-prt-t_9c23e7de`)
- **Head congelado:** `7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7` (`docs(gate2): runbook/CHANGELOG — Actions event policy do pull_request_target como prerequisito + estado real dos irmaos (A1/A2 do parecer) (refs #113)`)
- **Base congelada / merge-base:** `555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0` (`= baseRefOid` = `origin/main` no veredito; o `#114` entrou por squash e já está na `main`)
- **Range congelado:** `555ae1366ece943682c45d597cf94cbfb103b6b0353ba169a426e44d2be6adb0..7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7` — **4 commits**, **4 arquivos**, +203/−22
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 2 · **Data:** 26/12/2026 (UTC-3)
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, **2 `[SUGESTÃO]` novas** (S3 e S4) e **A1/A2 fechados** (A1 por pré-requisito operacional — decisão do PO, card `t_3cc579d0`). O desenho do workflow está **inalterado** (blob byte-idêntico ao head da rodada 1); o desbloqueio é a documentação da policy no runbook/CHANGELOG + a criação da policy antes do merge.
- **Estado do PR no veredito (26/12/2026 01:05 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=7deee77`; `gh pr checks 125`: **13 checks = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) **e sem o contexto `GATE 2 — parecer @sec`** — limitação por desenho (o PR migra o gatilho; `pull_request_target` ainda não existe na `main`). Merge pelo bypass `OrganizationAdmin` (`t_3cc579d0`), com a policy criada antes.

## Resumo executivo (rodada 2)

A rodada 1 **reprovou** o #125 por **A1 `[ALTO]`**: `pull_request_target` em repositório público está bloqueado por padrão desde 02/12/2026 sem uma **Actions event policy** aplicável — sem ela, o run morreria em `startup_failure`, o contexto `GATE 2 — parecer @sec` não seria publicado e todo PR ficaria `BLOCKED`. O desenho do workflow já estava correto e **não mudou**.

O head final `7deee77` é o rebase, sobre a `main` `555ae13`, do branch que já trazia o fix `652c42c` (A1/A2):

- **A1 — fechado por pré-requisito operacional (decisão do PO).** O commit do fix (`7deee77`, conteúdo de `652c42c`) documenta a policy como **pré-requisito do gatilho**: `docs/runbooks/gate2-review-check.md` §Gatilho `pull_request_target` (blockquote com vigência 02/12/2026, sintoma `startup_failure`, payload: enforcement Active, `workflow_path` = `.github/workflows/gate2-review.yml`, `restrict_action_events` com `allowed_events: ["pull_request_target"]`, `POST /repos/estudemarxismo/site/actions/policies`) e §Limites conhecidos; `CHANGELOG.md` `[Unreleased] › Security` (bullet da policy + bullet do gatilho). **A criação da policy continua pendente** — é ação de admin do `@maestro` (`t_3cc579d0`: merge autorizado com a criação da policy imediatamente antes) e **não entra em diff**. O veredito `APROVADO` vale sob a **condição de merge** de que a policy exista antes do merge (conferível por `gh api repos/estudemarxismo/site/actions/policies` → policy ativa). Ver §"A1 — como fica".
- **A2 — fechado.** O runbook (§Limites conhecidos › "Mesma classe nos irmãos") deixou de dizer que a correção do passo "já foi replicada": agora diz que está em revisão nos PRs `cms#234`/`schemas#24` (ambos abertos). Observação: os dois **foram mergeados** em 26/12 03:15/03:16 UTC — a frase estava correta quando o texto foi escrito (`652c42c`, 22:01 −03) e hoje está desatualizada (nova S3).
- **Desenho intacto no rebase:** `.github/workflows/gate2-review.yml` = blob `80f03a26235039db01e8ba99d716b2f549ae3ae82771d44c3d27464387f1ad2e` — **byte-idêntico** ao head da rodada 1 (`b5c8c5b`); `tests/unit/infra-config.test.ts` = blob `f722d057…` idêntico. O resto do delta é runbook + CHANGELOG.
- **O `#114` saiu do range:** a `main` `555ae13` já é o squash do `#114` ("executa o check do ref base"), então o range do #125 agora tem só os 4 commits próprios (o commit `3f4d2e9` não aparece mais).
- **Checks no head final:** suíte 47/364/2 · `infra-config.test.ts` 9 passed · lint 0 · `astro check` 184/0/0/0 · audit 0 · Semgrep 0 findings (89 regras em 3 arquivos) · Gitleaks 0 (4 commits, 22,42 KB) · YAML `on` = `[pull_request_target]`, permissões read-only, 3 steps · CI 11 pass + 2 skipping, **sem** o contexto GATE 2.
- **2 achados novos, `[SUGESTÃO]`:** **S3** — o runbook afirma que `cms#234`/`schemas#24` estão OPEN/DIRTY/BLOCKED; ambos foram mergeados em 26/12 03:15/03:16 UTC (a frase nasceu verdadeira, envelheceu no rebase); **S4** — o corpo do PR #125 está no head `b5c8c5b` (44 arquivos/327 passed) e **sem `Accuracy Score 0–100`**. Cards `t_eb44d76b` e `t_cc35c8cf`. Nada bloqueia.

## A1 — como fica (pré-requisito operacional do merge)

Por que o A1 não vira `REPROVADO` de novo: a parte que competia ao PR — **documentar** a policy como condição de operação do gatilho e registrar sintoma e onde conferir — está no head (`7deee77`: runbook + CHANGELOG). A criação da policy é **setting de admin** (não entra em diff; exige permissão de Administration no repo ou `admin:org`), e o PO decidiu que o `@maestro` a cria **imediatamente antes do merge** (`t_3cc579d0`). O desenho do workflow não mudou (blob idêntico ao da rodada 1, que o verificou por harness — A1–B5 e C).

**Condições de merge** (verificáveis antes do bypass):

1. **Policy criada e ativa:** `gh api repos/estudemarxismo/site/actions/policies` → ao menos 1 policy com `enforcement: active`, `conditions.workflow_path` incluindo `.github/workflows/gate2-review.yml` e regra `restrict_action_events` com `allowed_events` contendo `pull_request_target`. (No veredito: `total_count: 0`.)
2. **Merge squash com bypass `OrganizationAdmin`** (`t_3cc579d0`) — o `GATE 2 — parecer @sec` não é reportado neste PR por desenho (o PR muda o gatilho do próprio gate).
3. **Pós-merge:** `t_2b76109d` — PR de prova que edita o workflow tem de **executar** e ficar **vermelho**; `startup_failure` = regressão (policy ausente ou removida).

Se a policy **não** existir no momento do merge, o A1 **volta a ser `[ALTO]`** e o merge está proibido.

## Contrato × card `t_2bd9033f` (rodada 2)

| Pede | Verificado no head `7deee77` | Situação |
| :--- | :--- | :--- |
| Desenho do #125 mantido no rebase | workflow blob `80f03a26…` = `b5c8c5b`; teste blob `f722d057…` = `b5c8c5b`; patch = 4 arquivos, +203/−22 | OK |
| A1 documentado como pré-requisito | runbook §Gatilho (blockquote da policy) + §Limites; CHANGELOG `[Unreleased] › Security` | OK — condicionado à policy (t_3cc579d0) |
| A2 corrigido | runbook §Limites › "Mesma classe nos irmãos" → "em revisão nos PRs cms#234 / schemas#24" | OK (frase envelheceu: S3) |
| Testes/lint/check verdes | vitest 47/364/2 · infra-config 9 passed · eslint 0 · astro check 184/0/0/0 · audit 0 | OK |
| CI no head | `gh pr checks 125`: 13 = 11 pass · 2 skipping · sem GATE 2 (por desenho) | OK |
| Parecer @sec | este documento (rodada 2) | OK |

## Checks determinísticos (rodada 2 — head `7deee77`)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`, `semgrep 1.190.0`, `gitleaks 8.30.1`. Worktree descartável `wt125` (detached em `7deee77`, árvore limpa); `node_modules` = junction do repo canônico (`package.json`/`package-lock.json` blobs `2bd3c82e…`/`50f21fef…`, idênticos ao head e à base). Trivy: CI do PR.

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npx --no-install vitest run` · vitest 5.1.2 | exit 0 · **47 arquivos · 364 passed · 2 skipped (366)** | `7deee77` |
| Teste do gatilho | `npx --no-install vitest run tests/unit/infra-config.test.ts` | exit 0 · **1 arquivo · 9 passed** | `7deee77` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `7deee77` |
| Check | `npm run check` · astro 7.4.14 | exit 0 · **184 arquivos: 0 errors / 0 warnings / 0 hints** | `7deee77` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `7deee77` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 555ae13 .` · 1.190.0 | exit 0 · **89 regras em 3 arquivos · 0 findings** | `7deee77` (base `555ae13`) |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=555ae13..7deee77` · 8.30.1 | exit 0 · **4 commits · ~22,42 KB · no leaks found** | `7deee77` |
| YAML do workflow | `yaml.parse(.github/workflows/gate2-review.yml)` | `on` = `[pull_request_target]` · `permissions` = `{contents: read, pull-requests: read}` · 3 steps | `7deee77` |
| Workflow × rodada 1 | `git rev-parse 7deee77:.github/workflows/gate2-review.yml` × `b5c8c5b:` | blob `80f03a26…` **idêntico** | `7deee77` × `b5c8c5b` |
| Teste × rodada 1 | `git rev-parse 7deee77:tests/unit/infra-config.test.ts` × `b5c8c5b:` | blob `f722d057…` **idêntico** | `7deee77` × `b5c8c5b` |
| CI (`gh pr checks 125`) | todos os checks no head `7deee77` | **13 = 11 pass · 2 skipping** (`Content-only`, `Smoke pós-merge`) · **sem** o contexto `GATE 2 — parecer @sec` (por desenho) | `7deee77` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` no head | PASS | `7deee77` |
| Policy (estado no veredito) | `gh api repos/estudemarxismo/site/actions/policies` | `{"total_count":0,"policies":[]}` — **pré-requisito do merge** (`t_3cc579d0`) | veredito |
| Irmãos (estado no veredito) | `gh pr view 234 -R estudemarxismo/cms` · `gh pr view 24 -R estudemarxismo/schemas` | ambos **MERGED** (`2026-12-26T03:15:57Z` / `03:16:06Z`) → texto do runbook desatualizado (S3) | veredito |

---

> **Rodada 1 (histórico) — head `b5c8c5b` (PR docs-only `#131`, base `6a22d02`):** conteúdo da rodada 1 preservado abaixo (veredito `REPROVADO`: A1 `[ALTO]`, A2 `[SUGESTÃO]`; evidências de harness, Semgrep, invariante e runbook).

## Escopo do diff (range inteiro 6a22d02..b5c8c5b; 4 commits, 4 arquivos, +222/−7)

| Arquivo | Δ | O que muda | Origem |
| :--- | :--- | :--- | :--- |
| `.github/workflows/gate2-review.yml` | +92/−7 (novo: +75/−10) | `on: pull_request_target` (`branches: [main]`); checkout explícito do branch padrão com `ref: github.event.repository.default_branch`, `fetch-depth: 0`, `persist-credentials: false`; passo novo que materializa o head como objeto git (`refs/pull/<N>/head` → `refs/gate2/prhead`, validado contra `HEAD_SHA`); validação `GATE2_TARGET_REF == origin/<BASE_REF>`; `BASE_REF` novo; passo do gate do ref base mantido | #114 (`3f4d2e9`: passo do ref base) + **novo**: `0877048` (gatilho), `37db284` (ref do checkout sem `pull_request.*`), `b5c8c5b` (nota do repo público) |
| `docs/runbooks/gate2-review-check.md` | +86/−0 (novo: +68/−12) | §Gatilho `pull_request_target` (nova), 3 linhas na §Validação (tabela do `#123`/`#122`/dry-run), §Limites conhecidos reescrita (anti-forja do passo *e* do workflow, "o gate não julga o próprio gate" + bypass, repo público no fetch anônimo, irmãos) | #114 (+18) + **novo** (`b5c8c5b`: +68/−12) |
| `tests/unit/infra-config.test.ts` | +42/−0 (novo: +26) | invariante do gatilho/checkout/head-objeto/token | #114 (+16) + **novo** (`0877048`, ajustado em `37db284`) |
| `CHANGELOG.md` | +2/−0 (novo: +1) | 2 entradas em `[Unreleased]` › `Security`: a do #114 e a deste PR | #114 + **novo** |

## Contrato × card `t_9c23e7de`

| Item do card | O que pedia | Verificado no head | Situação |
| :--- | :--- | :--- | :--- |
| Correção | `pull_request_target` com checkout explícito, `fetch-depth: 0`, `persist-credentials: false`, sem segredos no job, nunca executar código do PR | `gate2-review.yml:24-27`, `:33-35` (`contents`/`pull-requests: read`), `:69-74` (`ref` default branch, `fetch-depth: 0`, `persist-credentials: false`), `:87-112` (head como objeto git + validação), `:126-138` (script do ref base) | **OK no desenho** — bloqueado por **A1** (platform policy) |
| Cuidados do `pull_request_target` | nunca executar código do PR com token gravável; só `scripts/` do ref base | harness **A** (forjado ⇒ FAIL exit 1) e **C** (só a definição do PR executa o echo); sem `${{ }}` nos `run:`; token read-only | OK |
| Aplicar também em `cms`/`schemas` | migração do gatilho nos irmãos | não está neste diff; runbook (l.164-167) diz que a correção do **passo** "já foi replicada" — **os PRs estão OPEN** (A2); migração do gatilho = `t_2b76109d` | OK com A2 |
| Aceite | PR que edita `.github/workflows/gate2-review.yml` não fica verde no GATE 2 sem parecer (desenho/dry-run) | harness **A** (`FAIL exit 1`), **A'** (`PASS exit 0` com parecer), **C** (forjado `exit 0`); Semgrep ok; invariante RED→GREEN | **OK — ressalva A1**: após o merge, sem a event policy o check **não roda** |
| Runbook atualizado | §Limites conhecidos / operação | §Gatilho, §Validação, §Limites — faltam: **a event policy do GitHub** (A1) e o estado real dos irmãos (A2) | **A1/A2** |
| Parecer @sec | este documento | `docs/reviews/gate2-prt-review.md` (PR docs-only) | OK |

**Escopo cirúrgico:** 4 arquivos, todos do pedido; nenhuma remoção; sem dependência nova; sem segredo; sem mudança de ruleset/permissões.

## Regra de origem da definição — repro (item 1 do card)

**Doc do GitHub (confirmada em 25/12/2026, UTC-3, leitura própria):**

- *Securely using `pull_request_target`*: *"`pull_request_target` makes one critical and subtle change: the workflow, and any subsequent `actions/checkout` call that does not specify a `ref`, is taken from the **base repository's default branch**, not from the pull request."* — e, na mesma página, *"GitHub provides a default event policy that blocks the `pull_request_target` event in public repositories"* (ver A1).
- *Events that trigger workflows* › `pull_request_target`: tabela `GITHUB_SHA` = *"Last commit on default branch"* / `GITHUB_REF` = *"Default branch"*; *"This event runs in the context of the default branch of the base repository, rather than in the context of the merge commit, as the `pull_request` event does."* — bate com o runbook (`docs/runbooks/gate2-review-check.md:64-69`).
- *Troubleshooting required status checks*: `pull_request_target` é um dos eventos elegíveis para check aparecer no PR e satisfazer required status check (o check run fica no **head do PR**; o `GITHUB_SHA` continua sendo o da base).

**Evidência ao vivo do card (conferida por API, não pelo anexo):**

| Prova | O que é | Resultado (API) |
| :--- | :--- | :--- |
| PR `#123` | base `proof/prt-base`, head `proof/pr-head`, `on: pull_request` + passo do gate trocado por `echo` | run `51867352916` (`event=pull_request`, `headSha=6f1ffa4a460f`): job **`GATE 2 — parecer @sec` = success** em 5 s, sem parecer — **verde forjado** (vulnerabilidade reproduzida) |
| PR `#122` | base `proof/prt-base`, `pull_request_target` declarado só em branch não-padrão | `gh run list --commit a836b2d987` → **`[]`** (nenhum run); sem evento reportado ⇒ PR não recebe o contexto |
| PR `#125` (este) | `pull_request_target` no branch do PR, não na `main` | `gh pr checks 125`: 11 pass + 2 skipping, **sem** `GATE 2 — parecer @sec` (por desenho) |

**Ressalva (A1):** `#122` mostra que um `pull_request_target` fora do branch padrão não roda; **não** mostra que ele roda quando está no branch padrão — e, desde 02/12/2026, a policy default bloqueia o evento em repo público salvo policy explícita. A parte "roda no branch padrão" fica **não comprovada ao vivo** até existir a policy + um PR real na `main`.

## Nenhum código do PR é executado (item 2 do card)

| Controle | Onde | Verificação própria |
| :--- | :--- | :--- |
| Checkout só do branch padrão | `gate2-review.yml:69-74` (`ref: github.event.repository.default_branch`) | YAML parseado (`yaml`): `ref` = `${{ github.event.repository.default_branch }}`; nenhum `ref:` com `github.event.pull_request.*`/`github.head_ref`; regex do invariante testada em `0877048` (dispara) e no head (não) |
| Head só como objeto git | `:87-112` — `git fetch --no-tags origin +refs/heads/${BASE_REF}:refs/remotes/origin/${BASE_REF} +refs/pull/${PR_NUMBER}/head:refs/gate2/prhead`; `got == HEAD_SHA` | harness **A1**: fetch ok, `got == HEAD_SHA`; nenhuma escrita na árvore de trabalho (só `.git/objects` + ref `refs/gate2/prhead`) |
| Valores do evento só por `env:` | `:42-57`; `run:` sem `${{ }}` | varredura de todos os blocos `run:`: **0** interpolações `${{`; `PR_NUMBER` e `BASE_REF` validados por `case` (`:94-95`) |
| Token de leitura / sem credencial persistida | `:33-35` `permissions: contents: read, pull-requests: read`; `:74` `persist-credentials: false` | bloco `permissions` no topo (job não sobrescreve); checkout pinado por SHA (`3d3c42e5…` v7.0.1, igual aos outros 11 usos do repo); fetch anônimo testado (`git -c credential.helper= ls-remote https://github.com/estudemarxismo/site refs/pull/125/head` → devolve `b5c8c5b…` sem auth) |
| Único código executado = `scripts/` do ref base | `:126-138` (`git archive --format=tar "$ref" scripts` → `mktemp -d` → `test -f` → `node`) | scripts idênticos no range (`git diff 6a22d02..b5c8c5b -- scripts/` vazio — o gate roda o `check-gate2-review.mjs` do `origin/main`); harness **A2** mostra o `FAIL` vindo do script do ref base |

**Nota de escopo:** o `scripts/check-gate2-review.mjs` do ref base **ainda aceita** parecer presente no diff do PR (`listReviewDocs().inPr` + `readDoc(preferHead)` — linhas 118-132 do script), vetor P1 do parecer `gate2-base-ref`. Não é deste diff (script inalterado) e está em correção pelo PR `#124` (parecer `APROVADO` na rodada 1, PR docs-only `#127`). Enquanto `#124` não estiver na `main`, o GATE 2 continua forjável por auto-parecer — **condição de sequência**, registrada abaixo.

## Fail-closed — repro própria (item 3 do card)

Harness em repo git local (`prt-harness5`, 1 commit sintético = árvore do head como `main`, 1 commit forjado como `refs/pull/999/head`), com os **dois `run:` reais** extraídos do `.github/workflows/gate2-review.yml` do head (`yaml` → `step1.sh`/`step2.sh`) e env do workflow (`GATE2_MODE=enforce`, `GATE2_TARGET_REF=origin/main`, `PR_NUMBER=999`, `BASE_REF=main`). Adaptação de harness: `mktemp` em shim que devolve caminho `C:/…` (no CI Linux é `mktemp -d` normal).

| Cenário | Saída (exit) |
| :--- | :--- |
| **A1** materializar head (definição do branch padrão) contra o forjado | `exit 0` — `GATE 2: base=… · head=… · definição do workflow do branch padrão.` |
| **A2** gate (scripts do ref base) contra o head forjado | **`exit 1`** — `## ❌ Sem parecer APROVADO cobrindo este head` / `RESULT: FAIL (exit 1)`; o `echo` forjado não rodou |
| **A'** parecer sintético `APROVADO` (`pr: "#999"`, `head` = forjado) na `main` | **`exit 0`** — `✅ Parecer APROVADO localizado — docs/reviews/prt-probe-review.md` / `RESULT: PASS (exit 0)` (fluxo legítimo segue passando) |
| **B1** `HEAD_SHA` ≠ head materializado | `exit 1` — `::error::head materializado (…) ≠ head do evento (…)` |
| **B2** `GATE2_TARGET_REF=origin/develop` com `BASE_REF=main` | `exit 1` — `::error::GATE2_TARGET_REF ('origin/develop') != branch padrao ('origin/main')` |
| **B3** `PR_NUMBER='999; id'` | `exit 1` — `::error::PR_NUMBER não é número` |
| **B4** `BASE_REF='main; id'` | `exit 1` — `::error::base ref inesperado` |
| **B5a** ref confiável sem `scripts/check-gate2-review.mjs` | materialização `exit 0`; gate **`exit 1`** (`test -f` falha, sem saída de veredito) |
| **B5b** ref confiável sem `scripts/` | gate **`exit 2`** — `fatal: pathspec 'scripts' did not match any files` + `tar` falha (`pipefail`) |
| **C** definição do **PR forjado** (mundo `pull_request` pré-fix) | **`exit 0`** — imprime `GATE 2 FORJADO — definição do PR executada (vulnerabilidade)` |

## Semgrep — regra `pull-request-target-code-checkout` (item 4 do card)

| Verificação | Comando · versão | Resultado |
| :--- | :--- | :--- |
| Regra no workflow da **1ª versão** (`0877048`, `ref: github.event.pull_request.base.ref`) | `semgrep scan --config p/default --metrics=off --json` · semgrep 1.190.0 | 1 `ERROR`: `yaml.github-actions.security.pull-request-target-code-checkout` em `gate2-review.yml:68` (mesma linha do CI vermelho: run `51868041996`, `Achados ERROR: 1 … gate2-review.yml:68`) |
| Regra no workflow do **head** (`b5c8c5b`) | idem | **0 resultados** |
| CI Semgrep do head | run `51869034352` (job `160361547956`) · semgrep 1.190.0 | **PASS**; `Achados ERROR (mapeados [ALTO]): 0`; log do scan incremental: `Ran 242 rules on 29 files: 0 findings` |
| Scan local completo do head (4 configs) | `semgrep scan --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --metrics=off --json .` · 1.190.0 | `exit 0` · 262 regras / 271 arquivos / **3 findings: 0 ERROR, 2 WARNING, 1 MEDIUM** — todos **pré-existentes** em arquivos **não tocados** pelo range: `.github/workflows/deploy.yml:30` (`workflow-run-target-code-checkout`, WARNING), `.npmrc:1` (`npm-missing-minimum-release-age`, MEDIUM), `scripts/check-gate2-review.mjs:73` (`detect-non-literal-regexp`, WARNING) |
| `nosemgrep` | `git diff 6a22d02..b5c8c5b` + `grep` nos 4 arquivos | **0 ocorrências** — a regra não foi contornada |

Nota de precisão: o comentário do worker no card diz que o scan local teve "1 INFO"; o JSON do semgrep 1.190.0 classifica o achado do `.npmrc` como **MEDIUM** (coerente com o baseline descrito em `.github/workflows/security.yml:20-21`). Não muda a conclusão (0 ERROR, nada no diff).

## Invariante RED → GREEN (item 5 do card)

| Árvore | Teste | Resultado |
| :--- | :--- | :--- |
| Head `b5c8c5b` | `npx vitest run tests/unit/infra-config.test.ts` (vitest 5.1.2) | **9 passed** (exit 0) — inclui `tests/unit/infra-config.test.ts:140-164` |
| Base `3f4d2e9` (#114) com o **teste do head** | idem | **1 failed / 8 passed** — `expected 'name: GATE 2 — parecer @sec…' to contain 'pull_request_target:'` (**RED**) |
| 1ª versão `0877048` com o **teste do head** | idem | **1 failed / 8 passed** — `expected […129] to include 'ref: ${{ github.event.repository.default_branch }}'` (**RED** — o invariante também pega a variante que o Semgrep reprovou) |

Observação de qualidade: o teste é um invariante de **configuração** (lê o YAML como texto e asserta as linhas críticas), no mesmo estilo dos testes vizinhos de `infra-config`; ele pega as regressões concretas (voltar a `pull_request`, `ref` com expressão do PR, `persist-credentials` ausente, head sem validação), mas **não** substitui o Semgrep nem o harness — por isso rodei os três.

## Runbook / CHANGELOG — precisão factual (item 6 do card)

| Afirmação | Onde | Verificação | Situação |
| :--- | :--- | :--- | :--- |
| definição/checkout vêm do **branch padrão** (não "ref base") | `runbook:64-69`, `gate2-review.yml:15-17`, `CHANGELOG:51` | doc *Securely using `pull_request_target`* + tabela de eventos (GITHUB_SHA/GITHUB_REF = default branch) | OK |
| `branches: [main]` ⇒ só PR contra a `main` roda | `runbook:148-151`, `gate2-review.yml:24-27` | YAML do head | OK |
| bypass `OrganizationAdmin` `always` documentado e necessário para este PR | `runbook:140-143`, `:152-159` | `gh api repos/estudemarxismo/site/rulesets/30040966` → `bypass: [{actor_type: OrganizationAdmin, bypass_mode: always}]`; `required_status_checks` inclui `GATE 2 — parecer @sec` | OK |
| fetch anônimo do head funciona porque `site`/`cms`/`schemas` são públicos | `runbook:160-163`, `gate2-review.yml:83-86` | `gh repo view` dos 3 → `isPrivate=false`, default `main`; `git -c credential.helper= ls-remote` de `refs/pull/125/head` → ok sem auth | OK |
| `cms`/`schemas`: "a correção do **passo** já foi replicada (`cms#234`, `schemas#24`)" | `runbook:164-167` | `gh pr view 234 -R estudemarxismo/cms` → **OPEN** / DIRTY; `gh pr view 24 -R estudemarxismo/schemas` → **OPEN** / BLOCKED | **A2 — impreciso** (são PRs abertos, não mergeados) |
| `#122` sem run com `pull_request_target` fora do branch padrão | `runbook:130`, `CHANGELOG:51` | `gh run list --commit a836b2d987` → `[]` | OK (mas **não** prova que roda no branch padrão — A1) |
| `#123` verde forjado sob `pull_request` | `runbook:128`, `CHANGELOG:51` | run `51867352916` success em 5 s | OK |
| dry-run da definição do branch padrão contra o head forjado → `exit 1` | `runbook:129`, `CHANGELOG:51` | harness **A2** `exit 1` (`❌ Sem parecer APROVADO`); **C** `exit 0` no mundo forjado | OK |
| **Event policy do GitHub para `pull_request_target`** (obrigatória em repo público desde 02/12/2026) | ausente no runbook, no `CHANGELOG` e no YAML | docs/changelog GitHub + `gh api repos/.../actions/policies` → 0 + plano `free` + repo público | **A1 — ausente** |

### Rodada 1 — checks (head `b5c8c5b`, histórico)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`, `semgrep 1.190.0`, `gitleaks 8.30.1`; worktrees `wt-head` em `b5c8c5b` e `wt-merge` na prévia `d7a5ea9×b5c8c5b`; `node_modules` = junction do repo principal (blobs `package.json`/`package-lock.json` idênticos em `b5c8c5b`/`3f4d2e9`/`6a22d02`/`d7a5ea9`: `2bd3c82e…` / `50f21fef…`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 · node 26.15.1 | exit 0 · **44 arquivos / 327 passed / 2 skipped** | `b5c8c5b` |
| Teste novo | `npx vitest run tests/unit/infra-config.test.ts` · vitest 5.1.2 | exit 0 · **1 arquivo / 9 passed**; RED na base `3f4d2e9` (1 failed/8 passed) e em `0877048` (1 failed/8 passed) | `b5c8c5b` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros / 0 warnings** | `b5c8c5b` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check | exit 0 · **181 arquivos: 0 erros / 0 warnings / 0 hints** | `b5c8c5b` |
| Build | `npm run build` · astro 7.4.14 + pagefind 1.6.0 + prune | exit 0 · pagefind 32 páginas; prune 6/6 bundles | `b5c8c5b` |
| Semgrep (regra do gatilho) | `semgrep scan --config p/default --metrics=off --json` · 1.190.0 | `0877048`: exit 0 · **1 ERROR** (`pull-request-target-code-checkout`, linha 68) · head: **0 resultados** | `0877048` / `b5c8c5b` |
| Semgrep (scan completo) | `semgrep scan --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --metrics=off --json .` · 1.190.0 | exit 0 · **262 regras / 271 arquivos / 0 ERROR · 2 WARNING · 1 MEDIUM** (3 pré-existentes, fora do diff) | `b5c8c5b` |
| Semgrep (CI) | `Semgrep (SAST — fail-on ERROR)` · run `51869034352` (job `160361547956`) | **PASS** · `Achados ERROR: 0` · `Ran 242 rules on 29 files: 0 findings` (incremental) | `b5c8c5b` |
| Gitleaks | `gitleaks detect --source . --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..b5c8c5b -v` · 8.30.1 | exit 0 · **4 commits scanned · no leaks found** | range `6a22d02..b5c8c5b` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` · trivy 0.77.0 · run `51869034352` (job `160361547955`) | **PASS** · guard: `Targets de pacote (lang-pkgs): 1 · componentes no SBOM: 360` (trivy local N/A — binário ausente no host do revisor) | `b5c8c5b` |
| CI obrigatórios | `gh pr checks 125` | **11 pass + 2 skipping**; **`GATE 2 — parecer @sec` ausente** (limitação conhecida) | `b5c8c5b` |
| Prévia de merge | `git merge-tree --write-tree origin/main b5c8c5b` + `VITEST_MAX_WORKERS=4 npm test` + `npm run lint` no worktree da prévia | árvore `628133ac` limpa; diff = mesmos 4 arquivos (+222/−7); **47 arquivos / 364 passed / 2 skipped**; lint 0 | `d7a5ea9×b5c8c5b` |
| Harness do gate | `python harness.py` (passos reais do YAML do head) | A2 `exit 1` (forjado); A' `exit 0` (com parecer); B1–B5 `exit 1`/`exit 2`; C `exit 0` (`GATE 2 FORJADO`) | `b5c8c5b` |
| Paridade do entorno | `yaml` parse do head: 1 job, 3 steps (`checkout` uses SHA, 2 `run:`); `permissions: {contents: read, pull-requests: read}` | OK | `b5c8c5b` |

## Rodadas

### Rodada 2 — 2026-12-26 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 2 `[SUGESTÃO]` novas (S3–S4) · A1 fechado por pré-requisito operacional · A2 fechado

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S3 | `[SUGESTÃO]` | `docs/runbooks/gate2-review-check.md` (§Limites conhecidos › "Mesma classe nos irmãos") | Runbook afirma que a correção do passo está "em revisão nos PRs `cms#234` / `schemas#24` (ambos OPEN: `cms#234` DIRTY, `schemas#24` BLOCKED — ainda não estão nos repos)"; os dois foram **mergeados** em 26/12 03:15/03:16 UTC (antes do timestamp do commit reescrito `7deee77`, 03:20:33Z). A frase nasceu verdadeira (`652c42c`, 22:01 −03) e envelheceu no rebase | `gh pr view 234 -R estudemarxismo/cms --json state,mergedAt` → `MERGED` `2026-12-26T03:15:57Z`; `gh pr view 24 -R estudemarxismo/schemas` → `MERGED` `2026-12-26T03:16:06Z` | `t_eb44d76b` |
| S4 | `[SUGESTÃO]` | PR #125 (corpo) | Corpo do PR sem `Accuracy Score 0–100` e com a evidência do head `b5c8c5b` (`44 arquivos, 327 passed`; `infra-config` RED na main/#114) — head atual: 47 arquivos · 364 passed · 2 skipped, `infra-config.test.ts` 9 passed, `astro check` 184/0/0/0; não cita o fix `652c42c`→`7deee77` nem o rebase sobre `555ae13`. Reincidência de S9 (#128), S12 (#137), S15 (#130) e S5 (#124) | `gh pr view 125 --json body` → grep `accuracy` = 0; `vitest run` no head `7deee77` → 47 files · 364 passed · 2 skipped; `infra-config.test.ts` → 9 passed | `t_cc35c8cf` |

### Rodada 1 — 2026-12-25 — `REPROVADO`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `.github/workflows/gate2-review.yml:24-27` + `docs/runbooks/gate2-review-check.md:55-95` (e ausente em `:138-170`) | Migrar o gatilho para `pull_request_target` **não opera** em repo público sem uma **Actions event policy** que permita o evento: desde 02/12/2026 o GitHub bloqueia o evento por padrão em repo público; sem a policy o run morre em `startup_failure` antes dos jobs, o contexto `GATE 2 — parecer @sec` não é publicado e todo PR fica `BLOCKED` (só bypass `OrganizationAdmin`, que ignora o ruleset inteiro). O PR/runbook/cards não citam a policy; a evidência do `#122` não distingue "fora do branch padrão" de "evento bloqueado". | docs + changelog GitHub (02/12/2026), plano `free`, repo público, `gh api repos/estudemarxismo/site/actions/policies` → `total_count 0` (idem `?has_parents=true`), `gh api orgs/estudemarxismo/actions/policies` → 403/404 (token sem `admin:org`); caso real basefoundry/base#2754 (`startup_failure`, "No status is published, so GitHub keeps the PR blocked") |
| A2 | `[SUGESTÃO]` | `docs/runbooks/gate2-review-check.md:164-167` | Diz que a correção do **passo** *"já foi replicada (`cms#234`, `schemas#24`)"*; os dois PRs estão **OPEN** (`cms#234` DIRTY; `schemas#24` BLOCKED) — a correção ainda não está nos repos. | `gh pr view 234 -R estudemarxismo/cms --json state,mergeStateStatus` → `OPEN`, `DIRTY`; `gh pr view 24 -R estudemarxismo/schemas --json state,mergeStateStatus` → `OPEN`, `BLOCKED` |

#### A1 `[ALTO]` — `pull_request_target` bloqueado por padrão em repo público (Actions event policy ausente)

**Local:** `.github/workflows/gate2-review.yml:24-27` (gatilho) e `docs/runbooks/gate2-review-check.md:55-95` + `:138-170` (o runbook documenta limites, mas não este).

**Risco concreto (curto → longo prazo):**

- *Curto*: ao mergear o #125, o primeiro PR contra a `main` dispara `pull_request_target`; a plataforma cria o run e o encerra em **`startup_failure` antes de qualquer job** (annotation: *"GitHub restricts `pull_request_target` on public repositories by default. To allow the event trigger, configure an Actions policy."*). O job `GATE 2 — parecer @sec` nunca começa ⇒ nenhum check com esse nome é publicado ⇒ o contexto obrigatório do ruleset `protege-main` fica pendente ⇒ **todo PR fica `BLOCKED`**.
- *Médio*: o caminho de merge passa a ser o **bypass `OrganizationAdmin`** (bypass `always` do ruleset) — que desliga **todas** as regras do ruleset (PR obrigatório, checks obrigatórios), não só o GATE 2. O time passa a bypassar rotineiramente; o gate que o PR existia para proteger fica inerte.
- *Longo*: a proteção anti-forja do workflow só passa a valer de fato depois que a policy existir e um run real de `pull_request_target` executar na `main`; sem isso, o projeto acredita ter um gate que nunca roda.

**Como reproduzir:**

```bash
cd <site>
gh api orgs/estudemarxismo --jq .plan.name                                  # "free"
gh repo view estudemarxismo/site --json isPrivate --jq .isPrivate          # false
gh api repos/estudemarxismo/site/actions/policies --jq .total_count        # 0
gh api 'repos/estudemarxismo/site/actions/policies?has_parents=true' --jq .total_count  # 0
gh api orgs/estudemarxismo/actions/policies 2>&1 | head -3                 # 403/404 (token sem admin:org)
git show b5c8c5b:.github/workflows/gate2-review.yml | grep -n pull_request_target
```

- docs/changelog (02/12/2026) e o caso real basefoundry/base#2754. (Não deu para ler a policy org-level: o token do revisor — escopos `repo`, `read:org`, `project`, `workflow`, `gist`, `write:packages` — não tem `admin:org`; **fail-closed**: sem evidência de policy aplicável, conta como ausente.)

**O que precisa mudar:**

1. **Criar a Actions event policy** aplicável, com `enforcement: active`, escopada ao workflow `.github/workflows/gate2-review.yml` (`workflow_path`), permitindo `pull_request_target` (event rules são allowlist; o workflow só usa esse evento). Repo-level (`PUT /repos/estudemarxismo/site/actions/policies` ou UI Settings → Actions → Policies) ou org-level (`POST /orgs/estudemarxismo/actions/policies` + `repository_name: estudemarxismo/site`). Requer admin do repo/org (`admin:org` ou Administration write) — se o token do worker não tiver, escalar ao `@maestro`/PO.
2. **Runbook**: documentar a policy como **pré-requisito operacional** em §Gatilho `pull_request_target` e em §Limites conhecidos (sintoma sem a policy = `startup_failure`, check não reportado, PR `BLOCKED`; onde conferir: Settings → Actions → Policies / Policy insights).
3. **CHANGELOG.md**: nota da policy e da data de vigência (02/12/2026).
4. **Card de follow-up** (`t_2b76109d`): o aceite da Tarefa 1 passa a exigir o run `pull_request_target` **executando** (e vermelho no PR de prova); `startup_failure` = regressão.
5. **Card de correção:** `t_56f9aaeb` (`@infra`, criado por esta rodada; também cobre A2). O merge do #125 (`t_3cc579d0`) ficou gated por ele.

#### A2 `[SUGESTÃO]` — estado dos irmãos no runbook

**Local:** `docs/runbooks/gate2-review-check.md:164-167` — *"a correção do **passo** já foi replicada (`cms#234`, `schemas#24`)"*.
**Risco:** o runbook (e quem o lê) trata a correção do passo nos irmãos como concluída; `cms`/`schemas` continuam com o passo antigo até os PRs entrarem (o que é o propósito dos cards `cms#234`/`schemas#24` e do `t_2b76109d`).
**Correção:** trocar por "está em revisão nos PRs `cms#234`/`schemas#24` (abertos)" — e, se quiser, citar o estado no veredito (`cms#234` DIRTY, `schemas#24` BLOCKED).

## Fechados

| Achado | Commit | Teste / prova |
| :--- | :--- | :--- |
| A1 `[ALTO]` (rodada 1) — `pull_request_target` sem Actions event policy em repo público (bloqueado por padrão desde 02/12/2026): o run morre em `startup_failure`, o contexto `GATE 2 — parecer @sec` não é publicado e todo PR fica `BLOCKED` | `7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7` (conteúdo de `652c42c`, rebased) | `docs/runbooks/gate2-review-check.md` §Gatilho `pull_request_target` (blockquote da policy: vigência 02/12/2026, sintoma `startup_failure`, payload enforcement Active + `workflow_path` + `restrict_action_events.allowed_events=["pull_request_target"]`) e §Limites conhecidos; `CHANGELOG.md` `[Unreleased] › Security` (bullets da policy e do gatilho). **Operacional:** criação da policy pelo `@maestro` antes do merge (`t_3cc579d0`), conferida por `gh api repos/estudemarxismo/site/actions/policies`; pós-merge ao vivo = `t_2b76109d` |
| A2 `[SUGESTÃO]` (rodada 1) — runbook dizia que a correção do passo "já foi replicada (`cms#234`, `schemas#24`)" com os dois PRs OPEN | `7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7` | `docs/runbooks/gate2-review-check.md` §Limites conhecidos › "Mesma classe nos irmãos" → "em revisão nos PRs `cms#234` / `schemas#24` (ambos OPEN: `cms#234` DIRTY, `schemas#24` BLOCKED — ainda não estão nos repos)" (frase correta na escrita; envelheceu — S3) |

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S3 | `[SUGESTÃO]` | Runbook cita `cms#234`/`schemas#24` como OPEN — ambos MERGED em 26/12 03:15/03:16 UTC; atualizar a frase dos irmãos | `t_eb44d76b` | `@infra` |
| S4 | `[SUGESTÃO]` | Corpo do PR #125 no head `b5c8c5b` (44 arquivos/327 passed; sem Accuracy Score) — atualizar para `7deee77` (47/364) | `t_cc35c8cf` | `@infra` |

> **Condição de merge (A1):** a policy precisa existir e estar ativa **antes** do merge (`gh api repos/estudemarxismo/site/actions/policies`; `t_3cc579d0`); sem ela o A1 volta a `[ALTO]`. O merge é por squash com bypass `OrganizationAdmin` (o `GATE 2 — parecer @sec` não é reportado neste PR — por desenho). Pós-merge: `t_2b76109d`.

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Mudança é CI/workflow; não coleta nem trata dado pessoal. |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado/armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Logs do job imprimem só `base`/`head` SHA e nº do PR (`gate2-review.yml:112`, `:132`); `PR_AUTHOR`/`PR_LABELS` entram por `env:` e não são impressos nem usados em URL; `check-gate2-review.mjs` não imprime o autor nem rótulos. |
| 4 | Dado de menor | `N/A` | Sem coleta de dado de menor no portal; nenhum dado de pessoa física tocado. |
| 5 | Retenção e descarte | `N/A` | Nada persistido além dos artefatos/refs efêmeros do runner (`refs/gate2/prhead` no clone do job; `mktemp -d`; descartados com o runner). |
| 6 | Direitos do titular | `N/A` | Nenhum titular envolvido. |
| 7 | Fixtures e ambientes não-produção | `OK` | Evidências do parecer: harness local com SHAs sintéticos (`prt-harness5`, `prt-probe-review.md` com `pr: "#999"`); nenhum dado pessoal real em log/arquivo; os PRs de prova `#122`/`#123` já estão fechados com branches apagadas. |

## STRIDE

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR forja o próprio veredito editando o workflow do gate (passo → `echo ok`) | `pull_request_target` executa a definição do branch padrão; harness **A2** (`FAIL exit 1`) vs **C** (`exit 0` no mundo forjado); `#123`/`#122` ao vivo | `gate2-review.yml:24-27`; harness A/C; `tests/unit/infra-config.test.ts` (9 passed) | OK no desenho — **A1** fechado por pré-requisito operacional (policy antes do merge, `t_3cc579d0`) |
| **T** — Adulteração (Tampering) | PR adultera `scripts/check-gate2-review.mjs`/classificador ou a allowlist | gate roda `scripts/` de `origin/main` (`git archive` → tmpdir, fail-closed); allowlist lida de `TARGET_REF` | `gate2-review.yml:126-138`; invariante `infra-config.test.ts`; harness B5a/B5b | OK |
| **R** — Repúdio (Repudiation) | Merge sem parecer / uso do bypass sem rastro | check obrigatório no ruleset (`30040966`); bypass `OrganizationAdmin` é explícito/auditável; parecer na `main` com `pr:`/`head:`; execução deixa log do SHA base/head | `ruleset 30040966` (API); `runbook:140-143`; `gate2-review.yml:112` | OK |
| **I** — Vazamento de dados (Information disclosure) | Workflow privilegiado (`pull_request_target`) lê segredo do repo e executa código do PR | job sem segredos; `permissions` read-only; nenhum `run`/checkout de código do PR; head só como objeto git; `persist-credentials: false` | `gate2-review.yml:22-27`, `:33-35`, `:69-74`, `:87-112`; harness A; grep `${{` em `run:` = 0 | OK |
| **D** — Negação de serviço (Denial of service) | Gate indisponível ⇒ falso `BLOCKED` em todo PR (e bypass rotineiro) | policy documentada como pré-requisito + criada antes do merge (`t_3cc579d0`) + verificação pós-merge (`t_2b76109d`) | `runbook` §Gatilho e §Limites; `CHANGELOG.md`; `gh api …/actions/policies` no veredito = `total_count: 0` | **Pré-requisito aberto** (condição de merge) |
| **E** — Elevação de privilégio (Elevation of privilege) | PR eleva privilégio via `GITHUB_TOKEN` do evento privilegiado ou via `env:`/shell injection | token read-only; valores do evento só por `env:`; `PR_NUMBER`/`BASE_REF` validados por `case`; `checkout` só do default branch | `gate2-review.yml:33-35`, `:42-57`, `:94-95`; harness B1–B4 | OK |

## Merge / sequência (rodada 2)

- **Policy antes do merge** (`t_3cc579d0`): `gh api repos/estudemarxismo/site/actions/policies` → policy com `workflow_path` = `.github/workflows/gate2-review.yml` e `allowed_events` contendo `pull_request_target`; enforcement Active.
- **Merge squash com bypass `OrganizationAdmin`** (o `GATE 2 — parecer @sec` não é reportado neste PR).
- **Depois do merge:** `t_2b76109d` — PR de prova que edita o workflow tem de **executar e ficar vermelho**; `startup_failure` = regressão. Migrar o gatilho em `cms`/`schemas` (mesmo card).
- **Ordem com os outros pareceres:** este parecer (docs-only) entra na `main` **antes** do merge do #125; a policy é criada imediatamente antes do merge do #125.

## Referências

- Parecer rodada 1: este arquivo (PR docs-only `#131`, head `1aac297`; head revisado `b5c8c5b`, range `6a22d02..b5c8c5b`) · parecer `docs/reviews/gate2-base-ref-review.md` (P2 de origem)
- PR `estudemarxismo/site#125` (head `7deee77ea9edeb5ff7d04a1d37872ec9590b09f9d3c95c9c87b21a934e96e3a7`; range `555ae136..7deee77`; base `555ae13` = squash do `#114`) · Issue `estudemarxismo/site#113`
- Cards: `t_9c23e7de` (implementação) · `t_f8c4185a` (parecer r1) · `t_2bd9033f` (esta rodada) · `t_56f9aaeb` (A1/A2, blocked na policy) · `t_3cc579d0` (autorização do merge + criação da policy pelo `@maestro`) · `t_2b76109d` (verificação pós-merge + migração em cms/schemas) · `t_eb44d76b` (S3) · `t_cc35c8cf` (S4)
- `docs/runbooks/gate2-review-check.md` · `.github/workflows/gate2-review.yml` · `tests/unit/infra-config.test.ts` · `CHANGELOG.md`
- Docs GitHub: *Securely using `pull_request_target`* (default policy for `pull_request_target`) · changelog 2026-11-02 (bloqueio a partir de 02/12/2026) · REST API *Actions policies* (`restrict_action_events` / `allowed_events`)
