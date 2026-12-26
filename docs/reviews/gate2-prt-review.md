---
feature: gate2-prt
issue: "#113"
pr: "#125"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..b5c8c5bdd980c114d933723784883cfab0b8aabb50eb1911aa58bd6bc2c484c6
head: b5c8c5bdd980c114d933723784883cfab0b8aabb50eb1911aa58bd6bc2c484c6
reviewed_at: 2026-12-25T21:50:00-03:00
verdict: REPROVADO
rounds: 1
risco_efetivo: alto
findings:
  bloqueante: 0
  alto: 1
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

# Review `@sec` — `gate2-prt` (site) — PR #125

- **Card:** `t_f8c4185a` (parecer) · **Card de implementação:** `t_9c23e7de` · **Issue:** `#113` · **PR:** `estudemarxismo/site#125` (`main` ← `ci/gate2-prt-t_9c23e7de`)
- **Head congelado:** `b5c8c5bdd980c114d933723784883cfab0b8aabb50eb1911aa58bd6bc2c484c6` (`docs(gate2): nota de repo publico no fetch anonimo do head + corolario do bypass do ruleset no runbook`)
- **Base do PR / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`baseRefOid`; `origin/main` no veredito = `d7a5ea9`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..b5c8c5bdd980c114d933723784883cfab0b8aabb50eb1911aa58bd6bc2c484c6` — 4 commits, 4 arquivos, +222/−7. **Deste PR (novo):** 3 commits (`0877048`, `37db284`, `b5c8c5b`), 4 arquivos, +170/−22; o 4º commit (`3f4d2e9`, #114) já foi aprovado no parecer `gate2-base-ref` (PR docs-only `#115`).
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026 (UTC-3)
- **Veredito:** **`REPROVADO`** — 0 `[BLOQUEANTE]`, **1 `[ALTO]` (A1)**, 0 `[MÉDIO]`, 1 `[SUGESTÃO]` (A2). O desenho do workflow está correto (itens 2–5 do card comprovados por reprodução própria); o bloqueio é de **operação**: desde 02/12/2026 o GitHub **bloqueia `pull_request_target` em repositório público por padrão** e não há Actions event policy aplicável — após o merge o gate morreria em `startup_failure`, o check obrigatório não seria reportado e todo PR ficaria `BLOCKED` (só bypass `OrganizationAdmin`, que ignora o ruleset inteiro).
- **Estado do PR no veredito:** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=b5c8c5b` (inalterado desde o handoff); `gh pr checks 125`: **11 pass + 2 skipping** e **sem** o contexto `GATE 2 — parecer @sec` — a limitação conhecida do card (um PR que muda o gatilho do gate não é julgado pelo check que muda; `pull_request` é lido do merge ref do PR, que só declara `pull_request_target`, e `pull_request_target` é lido da `main`, que só declara `pull_request`).
- **A `main` avançou durante a revisão** (`6a22d02` → `14239f6` #117 → `6b0ad5a` #111 → `12826b5` #121 → `d7a5ea9` #119). `git merge-tree --write-tree origin/main b5c8c5b` = árvore `628133ac` **limpa**; o diff da prévia contra a `main` vigente são os mesmos 4 arquivos (+222/−7); `npm test` na prévia = 47 arquivos / 364 passed / 2 skipped e `eslint .` 0 (§Checks).

## Resumo executivo

O PR fecha o residual **P2** do parecer `gate2-base-ref`: em `on: pull_request` o GitHub executava a **definição de workflow trazida pelo PR** (merge ref); editar `.github/workflows/gate2-review.yml` (passo do gate → `echo ok`) deixava o check obrigatório `GATE 2 — parecer @sec` **verde sem parecer** (reproduzido ao vivo no PR de prova `#123`, run `51867352916`: job PASS em 5 s sem parecer). O head troca o gatilho para `on: pull_request_target`, que — pela doc do GitHub e confirmado ao vivo — executa **sempre a definição do branch padrão** (a `main`). O job passa a:

- fazer **checkout explícito do branch padrão** (`ref: github.event.repository.default_branch`, `fetch-depth: 0`, `persist-credentials: false`) — `ref:` sem nenhuma expressão `github.event.pull_request.*`/`github.head_ref` (regra Semgrep `pull-request-target-code-checkout`, gate obrigatório);
- **materializar o head do PR só como objeto git** (`git fetch` de `refs/pull/<N>/head` → `refs/gate2/prhead`, validado contra `HEAD_SHA` do evento; fail-closed);
- passar os valores do evento **só por `env:`** (sem interpolação `${{ }}` em nenhum `run:`), com `PR_NUMBER`/`BASE_REF` validados e o token de **leitura** (`contents`/`pull-requests: read`);
- continuar rodando o **script do ref base** (`git archive origin/main scripts` → tmpdir → `node`), como defesa em profundidade.

**Verifiquei por reprodução própria** (harness local executando os passos reais extraídos do YAML do head contra um PR sintético forjado; §Repro):

- **A** (head com o passo do gate trocado por `echo` + `src/evil-proof.ts`): definição do branch padrão ⇒ materialização OK e gate **`FAIL (exit 1)` — `❌ Sem parecer APROVADO`**; o `echo` forjado **não** roda. Controle positivo (parecer `APROVADO` sintético na `main`): **`PASS (exit 0)`**.
- **C** (mesma árvore, definição do PR = mundo `pull_request` pré-fix): o passo forjado **executa** (`GATE 2 FORJADO`) e sai `exit 0` — a vulnerabilidade que o PR fecha.
- **B1–B5** fail-closed: head materializado ≠ `head.sha` → exit 1; `GATE2_TARGET_REF` ≠ `origin/<default branch>` → exit 1; `PR_NUMBER`/`BASE_REF` inválidos → exit 1; ref sem `scripts/check-gate2-review.mjs` → exit 1; ref sem `scripts/` → exit 2.
- **Semgrep**: a regra `pull-request-target-code-checkout` dispara (ERROR, linha 68) na 1ª versão (`0877048`, ref = `github.event.pull_request.base.ref`) e dá **0 resultados** no head; CI do head com `Achados ERROR: 0`; **0 `nosemgrep`** no diff.
- **Invariante** (`tests/unit/infra-config.test.ts:140-164`): **RED** no arquivo da base `3f4d2e9` (1 failed/8 passed) e também em `0877048` (ref proibido) → **GREEN** no head (9/9).
- **Regra de origem**: doc do GitHub (*Securely using `pull_request_target`* + tabela de eventos: `GITHUB_SHA`/`GITHUB_REF` = último commit/ref do branch padrão) e evidência ao vivo (`#123` verde forjado em `pull_request`; `#122` sem nenhum run com `pull_request_target` só em branch não-padrão).

**Por que `REPROVADO` (A1 `[ALTO]`):** os passos acima provam o desenho, mas **não** a vigência da plataforma. Em **02/12/2026** o GitHub passou a **bloquear o evento `pull_request_target` por padrão em repositórios públicos** (GitHub Free/Team/Enterprise Cloud) **salvo quando uma Actions event policy aplicável o permite explicitamente**. `estudemarxismo/site` é público e a org está no plano **Free**; `gh api repos/estudemarxismo/site/actions/policies` devolve `total_count: 0` (idem `?has_parents=true`); a listagem org-level exige `admin:org` e não há registro de policy em nenhum card/PR/runbook. Sem a policy, depois do merge cada run de `pull_request_target` morre em **`startup_failure` antes de qualquer job** (annotation *"GitHub restricts `pull_request_target` on public repositories by default. To allow the event trigger, configure an Actions policy."*) e **o contexto `GATE 2 — parecer @sec` não é publicado** ⇒ todo PR fica `BLOCKED` e o único caminho de merge volta a ser o bypass `OrganizationAdmin` do ruleset `protege-main` — que **desliga o ruleset inteiro** (não só o GATE 2). Ou seja: a proteção que o PR entrega não opera sem uma ação de admin, e o PR/runbook não a mencionam. O `#122` sem run é **ambíguo** entre "gatilho só vem do branch padrão" e "evento bloqueado pela policy" — não prova que o gatilho funciona na `main`.

**A2 `[SUGESTÃO]`** (precisão do runbook): `docs/runbooks/gate2-review-check.md:164-167` afirma que a correção do **passo** *"já foi replicada (`cms#234`, `schemas#24`)"*; os dois PRs estão **OPEN** (`cms#234` DIRTY; `schemas#24` BLOCKED) — ainda não estão nos repos.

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

## Checks determinísticos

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
+ docs/changelog (02/12/2026) e o caso real basefoundry/base#2754. (Não deu para ler a policy org-level: o token do revisor — escopos `repo`, `read:org`, `project`, `workflow`, `gist`, `write:packages` — não tem `admin:org`; **fail-closed**: sem evidência de policy aplicável, conta como ausente.)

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

Nenhum (rodada 1).

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | Actions event policy para `pull_request_target` (repo público, plano Free, vigência 02/12/2026) + documentar no runbook/CHANGELOG + aceite do `t_2b76109d` | `t_56f9aaeb` | `@infra` (ação de admin pode exigir `@maestro`/PO) |
| A2 | `[SUGESTÃO]` | Corrigir a frase "já foi replicada (`cms#234`, `schemas#24`)" no runbook (ambos OPEN) | `t_56f9aaeb` | `@infra` |

> A1 é `[ALTO]` ⇒ **reprova a rodada**; o fix entra em novo commit no branch do #125 (novo head ⇒ nova rodada de parecer `@sec`), e a policy (settings) é pré-requisito do merge.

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
| **S** — Falsificação (Spoofing) | PR forja o próprio veredito editando o workflow do gate (passo → `echo ok`) | `pull_request_target` executa a definição do branch padrão; harness **A2** (`FAIL exit 1`) vs **C** (`exit 0` no mundo forjado); `#123`/`#122` ao vivo | `gate2-review.yml:24-27`; harness A/C; `tests/unit/infra-config.test.ts:140-164` | OK no desenho — **A1** (policy) é pré-requisito para o gatilho rodar |
| **T** — Adulteração (Tampering) | PR adultera `scripts/check-gate2-review.mjs`/classificador ou a allowlist | gate roda `scripts/` de `origin/main` (`git archive` → tmpdir, fail-closed); allowlist lida de `TARGET_REF` | `gate2-review.yml:126-138`; invariante `infra-config.test.ts:124-138`; harness B5a/B5b | OK |
| **R** — Repúdio (Repudiation) | Merge sem parecer / uso do bypass sem rastro | check obrigatório no ruleset (`30040966`); bypass `OrganizationAdmin` é explícito/auditável; parecer na `main` com `pr:`/`head:`; execução deixa log do SHA base/head | `ruleset 30040966` (API); `runbook:140-143`; `gate2-review.yml:112` | OK |
| **I** — Vazamento de dados (Information disclosure) | Workflow privilegiado (`pull_request_target`) lê segredo do repo e executa código do PR | job sem segredos; `permissions` read-only; nenhum `run`/checkout de código do PR; head só como objeto git; `persist-credentials: false` | `gate2-review.yml:19-23`, `:33-35`, `:69-74`, `:87-112`; harness A; grep `${{` em `run:` = 0 | OK |
| **D** — Negação de serviço (Denial of service) | Gate indisponível ⇒ falso `BLOCKED` em todo PR (e bypass rotineiro) | — | **A1**: policy default do GitHub bloqueia `pull_request_target` em repo público desde 02/12/2026; repo público/Free; policy = 0 | **A1 aberto** |
| **E** — Elevação de privilégio (Elevation of privilege) | PR eleva privilégio via `GITHUB_TOKEN` do evento privilegiado ou via `env:`/shell injection | token read-only; valores do evento só por `env:`; `PR_NUMBER`/`BASE_REF` validados por `case`; `checkout` só do default branch | `gate2-review.yml:33-35`, `:42-57`, `:94-95`; harness B1–B4 | OK |

## Merge / sequência (observações, não achados)

- **Empilhamento no `#114`.** O #125 inclui o commit `3f4d2e9` (#114, parecer `gate2-base-ref` aprovado). Se o #114 não entrar antes, o squash do #125 leva os dois juntos; o parecer `gate2-base-ref` cobre o `3f4d2e9`.
- **Conflito com o `#124` no `CHANGELOG.md`.** `git merge-tree --write-tree 05c4b89 b5c8c5b` → `CONFLICT (content)` em `CHANGELOG.md` (linhas adjacentes em `[Unreleased]` › `Security`); o runbook auto-mergeia. Quem entrar por último resolve mantendo as duas entradas.
- **`#124` (auto-parecer) deve entrar junto.** O script do ref base ainda lê parecer do diff do PR (`inPr`/`preferHead`); até o #124 estar na `main`, o GATE 2 segue forjável por um PR que inclua o próprio parecer. Fora do diff deste PR; parecer do #124 já aprovado (PR docs-only `#127`).
- **Re-disparo após o merge do parecer/POLICY.** O GATE 2 só roda em evento de PR; depois de a policy existir e de o parecer/policy docs entrarem, re-disparar o `GATE 2` do #125 (ou do novo head) explicitamente — e o acompanhamento ponta-a-ponta é o `t_2b76109d`.
- **Limitação conhecida registrada no card:** este PR não fica verde no próprio check (`GATE 2 — parecer @sec` não é reportado; `mergeStateStatus: BLOCKED`); o merge depende do bypass `OrganizationAdmin` (card `t_3cc579d0`), agora **gated** pelo `t_56f9aaeb` (A1).
