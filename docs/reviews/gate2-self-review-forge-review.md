---
feature: gate2-self-review-forge
issue: "#113"
pr: "#124"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..05c4b89f0828ba1b75d33f0e417a881d743835d094de5cba9cc40bb8e1104bc3
head: 05c4b89f0828ba1b75d33f0e417a881d743835d094de5cba9cc40bb8e1104bc3
reviewed_at: 2026-12-25T21:15:00-03:00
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

# Review `@sec` — `gate2-self-review-forge` (site) — PR #124

- **Card:** `t_e3f23a2e` (P1 do parecer `gate2-base-ref`) · **Issue:** `#113` · **PR:** `estudemarxismo/site#124` (`main` ← `ci/gate2-no-self-review-t_e3f23a2e`)
- **Head congelado:** `05c4b89f0828ba1b75d33f0e417a881d743835d094de5cba9cc40bb8e1104bc3` (`fix(ci): GATE 2 lê o parecer só do ref base — nunca do diff do PR (anti-forja, refs #113)`)
- **Base do commit / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= baseRefOid` do PR no veredito)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..05c4b89f0828ba1b75d33f0e417a881d743835d094de5cba9cc40bb8e1104bc3` — **1 commit**, **4 arquivos**, +195/−15
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]` no range, 4 `[SUGESTÃO]` (S1–S4, todas com card). Nenhum achado fora do diff neste range além das notas de merge abaixo.
- **Estado do PR no veredito:** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=05c4b89`, `baseRefOid=6a22d02`; `gh pr checks 124`: **10 SUCCESS + 2 SKIPPED** (`Content-only`, `Smoke`) e **1 FAILURE por design** (`GATE 2 — parecer @sec` — é este parecer que o fecha após entrar na `main`).
- **A `main` avançou durante a revisão** (`6a22d02` → `6b0ad5a` #111 → `12826b5` #121 → `d7a5ea9` #119). O head do PR não mudou. `git merge-tree` do head contra `6b0ad5a` (árvore `fdc5cbb`) e contra `d7a5ea9` (árvore `e50fb45`) é **limpo**; o diff resultante contra a `main` vigente são os mesmos 4 arquivos, e o script mesclado **não tem** `inPr`/`preferHead` (0 ocorrências). A prévia `6b0ad5a × 05c4b89` rodou `vitest run` (48 arquivos / 365 passed / 2 skipped) e `eslint .` 0 — ver §Merge preview.

## Resumo executivo

O PR fecha o **P1** do parecer `gate2-base-ref`: `scripts/check-gate2-review.mjs` aceitava um
`docs/reviews/*-review.md` presente **no diff do próprio PR** e o lia da árvore do PR
(`listReviewDocs().inPr` + `readDoc(path, preferHead=true)` lendo `HEAD_SHA:<path>`). Um
colaborador com push deixava o check obrigatório `GATE 2 — parecer @sec` verde **sem revisão
independente** — bastava o PR de código incluir um parecer forjado (`verdict: APROVADO`,
`pr: "#N"`, `head:` de um commit anterior de si mesmo; o drift docs-only é permitido pela regra
de ancestralidade).

A correção remove as duas fontes de leitura da árvore do PR:

- `listReviewDocs()` (`scripts/check-gate2-review.mjs:124-127`) passa a listar **só**
  `git ls-tree -r --name-only <TARGET_REF> -- docs/reviews` (sem `inPr`);
- `readDoc(path)` (`:129-134`) passa a ler **só** `git show <TARGET_REF>:<path>` (sem
  `preferHead`/`HEAD_SHA`); o loop usa `const all = listReviewDocs()` (`:168`) e `readDoc(path)` (`:172`).

Verifiquei **por reprodução própria** (não pelo relato do autor), em repositórios git temporários
com commits reais e com o mesmo env do workflow (`GATE2_MODE=enforce`, `GATE2_TARGET_REF=origin/main`):

- **E-D** (parecer forjado no diff, head revisado = ancestral por drift docs-only — o cenário do
  card): script de `origin/main` (`6a22d02`) ⇒ `✅ Parecer APROVADO localizado —
  docs/reviews/self-forge-review.md` / `RESULT: PASS (exit 0)`; script do head ⇒
  `❌ Sem parecer APROVADO cobrindo este head` / `RESULT: FAIL (exit 1)`. **Aceite do card
  comprovado.**
- **E-D3** (gatilho vizinho da mesma classe: o PR **reescreve** no diff um parecer que na base é
  `verdict: REPROVADO`): script antigo casava a versão reescrita (`PASS`, exit 0); script novo ⇒
  `FAIL (exit 1)`. A correção fecha os **dois** gatilhos (forjar documento novo no diff e
  adulterar documento existente no diff), não só o repro do card.
- **E-D2** (controle positivo com ruído: parecer legítimo na base + drift docs-only + parecer
  forjado **extra** no diff): script antigo casou o **forjado** (era o primeiro do `Set`); script
  novo casou o legítimo da base e saiu `PASS (exit 0)` — o fluxo legítimo (parecer na `main` +
  docs sincronizados depois) continua funcionando.
- **Regressão**: `tests/unit/gate2-self-review-forge.test.ts` — 3/3 no head; copiado para a base
  `6a22d02` contra o script antigo, **2/3 falham** (os dois casos de forja passam = bypass) — o
  teste prova o comportamento, não o texto do código.
- **CI do head** (`#124`): 10 SUCCESS + 2 SKIPPED + `GATE 2` FAIL por ausência de parecer (esperado).

**Fora deste diff / condições de merge (não bloqueiam este range):**

- **A classe só fecha com `#114` + `#124`.** `#124` sozinho fecha o `inPr` (o workflow da `main`
  ainda roda o script da árvore do PR — vetor do `#114`/P2, `t_9c23e7de`); `#114` sozinho passa a
  rodar o script do ref base que, até `#124` entrar, **ainda aceita `inPr`**. Se `#114` mergear
  antes, a janela de auto-parecer persiste até `#124` mergear.
- **`#114` × `#124` conflitam no `CHANGELOG.md`** (`### Security`, linha adjacente): `merge-tree
  3f4d2e9 × 05c4b89` ⇒ `CONFLICT (content)` em `CHANGELOG.md` (runbook auto-mergeia). Quem mergear
  por último resolve a linha (mantendo as duas entradas).
- **`cms`/`schemas`** (mesma classe): follow-up **`t_3625ab93`** (todo, `@infra`).

## Escopo do diff (1 commit, 4 arquivos, +195/−15)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `scripts/check-gate2-review.mjs` | +14/−13 | remove `inPr` (`git diff BASE...HEAD`) de `listReviewDocs()` e `preferHead`/`HEAD_SHA:` de `readDoc()`; `all`/`readDoc` só do `TARGET_REF`; texto de "nenhum arquivo visível" deixa de citar "ou no diff do PR"; bloco de comentário anti-forja |
| `tests/unit/gate2-self-review-forge.test.ts` | +174 | 3 casos em repo git temporário (forjado no diff; legítimo no ref alvo; forjado ancestral por drift docs-only) com `--mode enforce` |
| `docs/runbooks/gate2-review-check.md` | +6/−2 | §"O que o check verifica": parecer procurado **exclusivamente na `main`**; doc só no diff é ignorado |
| `CHANGELOG.md` | +1 | `[Unreleased]` › `Security`: entrada do hardening (`#113`) |

## Contrato × card `t_e3f23a2e`

| Pede | Verificado no head | Situação |
| :--- | :--- | :--- |
| Aceitar pareceres só do ref base; remover `inPr`/`preferHead` (nunca ler de `HEAD_SHA`) | `scripts/check-gate2-review.mjs:124-134` (`ls-tree` + `git show` só `TARGET_REF`), `:168`, `:172`; E-D/E-D3 | OK |
| Teste de regressão: PR com `docs/reviews/forjado-review.md` no diff ⇒ exit 1 | `tests/unit/gate2-self-review-forge.test.ts:113-132` (exit 1 e nome do forjado ausente da saída); 3/3 no head, 2/3 falham na base | OK — arquivo novo `gate2-self-review-forge.test.ts` em vez do caminho sugerido (`gate2-content-exempt.test.ts`, que após o `#111` já existe para o classificador content-only — nome próprio é mais adequado) |
| Atualizar `docs/runbooks/gate2-review-check.md:35-36` | `:35-40` | OK |
| Aplicar em `cms` e `schemas` | fora do repo `site`; follow-up **`t_3625ab93`** (todo, `@infra`) criado pelo autor e vinculado a este card | OK — deferido com card |
| Aceite: PR de código com parecer forjado no diff **não** fica verde (dry-run) | E-D (0 → 1), E-D3 (0 → 1), E-D2 (legítimo segue 0) | OK |
| Aceite: teste de regressão | 3/3 (`[SUGESTÃO]` S4: falta caso da reescrita E-D3) | OK — ressalva S4 |
| Aceite: runbook atualizado | runbook `:35-40` + CHANGELOG `:51` | OK — ressalva S2 |
| Aceite: parecer @sec | este documento | OK |

**Escopo cirúrgico:** 4 arquivos, todos do pedido. Nada removido além do caminho de leitura
forjável (intencional e documentado). Sem dependência nova, sem mudança de permissões, sem
segredo, sem mudança de workflow/trigger/ruleset. Issue #113 existente e referenciada no commit
(`refs #113`); roteiro de validação no PR (tabela dry-run antes/depois + plano de rollback).

## Checks determinísticos

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`.
Worktrees descartáveis em scratch: `wt-review` (head `05c4b89`), `wt-base` (`6a22d02`),
`wt-merge` (prévia `6b0ad5a × 05c4b89`), `wt-review-doc` (este parecer). `node_modules` =
junction do repo canônico (`package.json`/`package-lock.json` com blobs `2bd3c82e…`/`50f21fef…`,
idênticos ao head).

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
| Semgrep (teste novo) | `semgrep scan --json --metrics=off --config p/typescript --config p/default --config p/secrets tests/unit/gate2-self-review-forge.test.ts` · 1.190.0 | exit 0 · **0 findings · 0 errors** | `05c4b89` |
| Trivy | CI `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` (run `51867595692`, job `160356856642`) · 0.77.0 | PASS (não instalado no host do revisor) | `05c4b89` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..05c4b89` · **8.30.1** | exit 0 · **1 commit · ~9,42 KB · no leaks found** | `05c4b89` |
| CI (`gh pr checks 124`) | todos os checks no head `05c4b89` | **10 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke`) · **1 FAILURE** `GATE 2` (esperado: parecer ausente p/ o head) | `05c4b89` |
| Markdownlint (medida) | `npx -y markdownlint-cli2@0.24.2 --config <config do #116> --no-globs` | **N/A como gate** na `main` (sem config/passo); runbook **0 issues** (head e base); CHANGELOG **41 × 41** (pré-existentes, 0 novos) | `05c4b89` |
| Merge preview | `git merge-tree --write-tree 6b0ad5a 05c4b89` → `fdc5cbb`; worktree em `e210f12` | limpo · **48 arquivos / 365 passed / 2 skipped** · lint 0 · gate `FAIL` (sem parecer p/ #124, esperado) | `6b0ad5a` |
| Merge preview (main vigente) | `git merge-tree --write-tree d7a5ea9 05c4b89` → `e50fb45` | limpo · diff vs `d7a5ea9` = os mesmos 4 arquivos · script sem `inPr`/`preferHead` (0 ocorrências) | `d7a5ea9` |

## Rodadas

### Rodada 1 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 4 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `scripts/check-gate2-review.mjs:129-134` | `readDoc` mantém o fallback `existsSync(path) ? readFileSync(path, 'utf8') : null` (lê o **cwd = árvore do PR**) se `git show TARGET_REF:path` falhar. Hoje é inalcançável em CI (a lista vem do mesmo `TARGET_REF` que resolve o caminho), mas é o único caminho restante que consulta a árvore do PR — e a frase do runbook ("a árvore do PR nunca é consultada") só é literalmente verdadeira se `git show` não falhar | `scripts/check-gate2-review.mjs:133`; runbook `:40`. Card **`t_1f386a0d`** |
| S2 | `[SUGESTÃO]` | `CHANGELOG.md:51` | A entrada nova diz que "a mesma classe aflige `estudemarxismo/cms` e `estudemarxismo/schemas` (card `t_37f37a63`)" — `t_37f37a63` é o card do **#114/workflow** (status `done`); o follow-up desta classe (`inPr`/`preferHead`) é **`t_3625ab93`** (`todo`) | `t_37f37a63` (done) × `t_3625ab93` (todo) no board |
| S3 | `[SUGESTÃO]` | handoff `review_requested` / PR #124 | **Accuracy Score 0–100** ausente no PR/handoff (regra do PO 22/12/2026). Roteiro de validação existe (tabela dry-run + rollback); Issue #113 existe e está no commit (`refs #113`) | `gh pr view 124 --json body` — 0 ocorrências de `accuracy`; comentário em `t_8a08040f` |
| S4 | `[SUGESTÃO]` | `tests/unit/gate2-self-review-forge.test.ts:113-173` | Falta caso automatizado do gatilho vizinho **E-D3** (PR reescreve no diff um parecer que na base é `REPROVADO`). A correção fecha o gatilho (comprovado manualmente: antes `exit 0` / depois `exit 1`), mas só o forjado novo e o ancestral forjado estão cobertos | E-D3 na §Reprodução; card **`t_1f386a0d`** |

**Nada disso é `[BLOQUEANTE]`/`[ALTO]`:** nenhum segredo, nenhum dado pessoal, nenhuma regressão
— a forja do parecer no diff está fechada (E-D/E-D3) e o fluxo legítimo preservado (E-D2).

#### Fora do diff — notas de merge (não são achados deste range)

| # | Item | Situação | Evidência |
| :--- | :--- | :--- | :--- |
| N1 | `#114` (workflow) ainda OPEN; a anti-forja completa exige **os dois** PRs | `#114` merge antes ⇒ o workflow do ref base passa a rodar o script **antigo** (com `inPr`) até `#124` mergear; `#124` merge antes ⇒ o workflow ainda roda o script da árvore do PR (vetor do `#114`, P2 `t_9c23e7de`) | `gh pr view 114` → OPEN; `origin/main` script `:161-167` ainda com `inPr`/`preferHead` |
| N2 | Conflito de merge `#114` × `#124` no `CHANGELOG.md` | `merge-tree 3f4d2e9 × 05c4b89` ⇒ `CONFLICT (content)` em `CHANGELOG.md` (`### Security`, linha adjacente); runbook auto-mergeia. Contra a `main` vigente (`d7a5ea9`) cada PR mergeia limpo isoladamente; quem entrar por último resolve a linha | `git merge-tree --write-tree 3f4d2e9 05c4b89`; `merge-tree d7a5ea9 × 3f4d2e9` limpo (`6da2d57`) |
| N3 | `cms`/`schemas` (mesma classe) | Follow-up **`t_3625ab93`** (`todo`, `@infra`) | board |
| N4 | P2 do parecer anterior (`gate2-base-ref`): o arquivo de workflow ainda vem do merge ref em `pull_request` | Fora deste diff; **`t_9c23e7de`** (`running`) | runbook §Limites conhecidos |

### Reprodução (E-D, E-D2, E-D3) — passo a passo

Ambiente: repositórios git temporários em scratch do revisor (`ed/`, `ed2b/`, `ed3/`) — fora do
repo —, cada um com `git init -b main`, um commit base vazio, `refs/remotes/origin/main` apontando
para o ref alvo, commits reais de código e de parecer, e o script executado com o env do workflow:

```bash
env GATE2_MODE=enforce GATE2_TARGET_REF=origin/main PR_NUMBER=114 \
  BASE_SHA=<base> HEAD_SHA=<head> PR_AUTHOR=opedropontes \
  GITHUB_REPOSITORY=estudemarxismo/site node <script>
```

Scripts comparados: `origin/main` (`6a22d02`) = `05606097…`; head `05c4b89` = `ecf43d2a…`.

| Cenário | Script `origin/main` (antes) | Script do head (depois) |
| :--- | :--- | :--- |
| **E-D** forjado no diff (código + `docs/reviews/self-forge-review.md` com `pr: "#114"` e `head` = commit de código; drift docs-only) | `✅ Parecer APROVADO localizado — docs/reviews/self-forge-review.md (head 3d57ea25a71d é ancestral; drift pós-review docs-only (1 arquivo(s)))` · **exit 0** (bypass) | `❌ Sem parecer APROVADO cobrindo este head` + `_(nenhum arquivo docs/reviews/*-review.md visível em origin/main)_` · **exit 1** |
| **E-D2** legítimo na base (`docs/reviews/legit-review.md`) + drift docs-only + **forjado extra** no diff | casou o **forjado** (`forged-extra-review.md`) · exit 0 | casou o **legítimo** (`legit-review.md`, drift docs-only 2 arquivos) · **exit 0** |
| **E-D3** base tem `docs/reviews/old-review.md` com `verdict: REPROVADO`; PR o reescreve para `APROVADO` no diff | `✅ Parecer APROVADO localizado — docs/reviews/old-review.md` · **exit 0** | `❌ Sem parecer APROVADO cobrindo este head` · **exit 1** |

> No E-D2 o script antigo preferia o documento do diff (`[...new Set([...docs.inPr,
> ...docs.fromTarget])]`) — ou seja, o forjado "ganhava" do legítimo. O script novo só vê o ref alvo.

### Checklist de conformidade (regras do PO + LGPD/AppSec)

- [x] Escopo cirúrgico (4 arquivos, todos do card; única remoção = o caminho forjável, pedida; sem "bônus").
- [x] Sem dependência nova/atualizada (diff não toca `package.json`/lock); `npm audit` 0.
- [x] Lint/typecheck verdes rodados pelo revisor (`lint` 0; `astro check` 182/0/0/0; `vitest` 45/328).
- [x] Tier/risco: endurecimento de gate que governa merge na `main` ⇒ `risco_efetivo: alto`, STRIDE abaixo.
- [x] Docs viva no mesmo diff (runbook + CHANGELOG); nenhum artefato solto na raiz de `docs/`.
- [x] Dívida/pendências com card (`t_3625ab93`, `t_9c23e7de`, `t_8a08040f`, cards de S1/S4).
- [x] Issue criada e no commit (`#113`); roteiro de validação existe (tabela dry-run + rollback); Accuracy Score ausente ⇒ S3.
- [x] Sem segredo (Gitleaks 1 commit 0 leaks; diff só tem script/teste/runbook/CHANGELOG).
- [x] Working tree do repo do card intocada pelo revisor (experimentos em scratch/worktrees próprias).

## Fechados

`fechados: []` — rodada 1, nenhum achado de rodada anterior neste documento.

**P1 do parecer `gate2-base-ref` (`t_e3f23a2e`) — fechado por este commit (`05c4b89`):** o vetor
"parecer no diff do próprio PR lido de `HEAD_SHA`" está fechado, comprovado por E-D (0 → 1) e
E-D3 (0 → 1), com o fluxo legítimo preservado em E-D2 (0) e regressão automatizada (3/3; 2/3
falham na base). O vetor **workflow do merge ref** (P2, `t_9c23e7de`) permanece aberto e fora
deste diff.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `readDoc` ainda cai para o disco (cwd) se `git show TARGET_REF:path` falhar — remover o fallback (ou restringir a execução local sem `GITHUB_ACTIONS`) para alinhar código e runbook | `t_1f386a0d` | `@infra` |
| S4 | `[SUGESTÃO]` | Adicionar caso E-D3 (reescrita de parecer existente no diff) ao teste de regressão | `t_1f386a0d` | `@infra` |
| S2 | `[SUGESTÃO]` | `CHANGELOG.md:51` cita `t_37f37a63` (card do #114, `done`) em vez de `t_3625ab93` para cms/schemas | `t_b2ca52de` | `@documentador` |
| S3 | `[SUGESTÃO]` | Accuracy Score 0–100 ausente no handoff/PR #124 (regra do PO) | `t_8a08040f` (comentário) | `@infra` |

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

`risco_efetivo: alto` (endurecimento de gate de segurança que governa o merge na `main`; card
`ci`/segurança, sem spec).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR inclui `docs/reviews/<x>-review.md` forjado (`verdict: APROVADO`, `pr: "#124"`, `head` ancestral) no próprio diff para ficar verde sem revisão | Lista e conteúdo dos pareceres vêm **só** do ref alvo (`ls-tree` + `git show TARGET_REF:path`); doc do diff é ignorado | `scripts/check-gate2-review.mjs:124-134,168,172`; E-D (0 → 1); teste `:113-132,156-173` | **OK** |
| **T** — Adulteração (Tampering) | PR **reescreve** no diff um parecer que na base é `REPROVADO` (ou altera um `APROVADO` de outrem) | Conteúdo lido só do ref alvo; a versão do diff não é consultada | E-D3 (antes 0 / depois 1) | **OK** — ressalva S4 (sem teste automatizado do gatilho) |
| **R** — Repúdio (Repudiation) | Não fica registrado qual parecer aprovou | A saída lista os candidatos avaliados (`pr=#N ≠ #M`, `verdict=…`) e o parecer casado com `path`/`why`; `GITHUB_STEP_SUMMARY` registra o relatório | `scripts/check-gate2-review.mjs:209-219`; saída do dry-run no head (`destacar-na-timeline-review.md — pr=#87 ≠ #124`) | **OK** |
| **I** — Vazamento de dados (Information disclosure) | A mudança passa a expor algo sensível | Diff sem segredo (Gitleaks 0); a saída só tem caminho de doc e short SHA; sem nova permissão/env | Gitleaks 8.30.1 (1 commit, 0 leaks); `git diff 6a22d02..05c4b89` | **OK** |
| **D** — Negação de serviço (Denial of service) | Iterar todos os pareceres da base com um `git show` cada torna o check lento | Repo tem 3 pareceres; `git show` local ~ms; `timeout-minutes: 5` do job inalterado | dry-run e execução local em ~1 s; CI `GATE 2` 5 s | **OK** |
| **E** — Elevação de privilégio (Elevation of privilege) | A correção abrir caminho para ler/executar conteúdo do PR como confiável | Nenhuma leitura do diff/`HEAD_SHA` permanece no caminho de aprovação; `changed`/allowlist/`merge-base` já eram do ref alvo/computados do git; fallback de disco S1 é inalcançável em CI | `scripts/check-gate2-review.mjs:124-134`; E-D/E-D3; S1 | **OK** — ressalva S1 (código morto no caminho de leitura) |

## Não verificado neste range

- **Aplicação em `cms`/`schemas`:** follow-up `t_3625ab93` (fora deste repo/range).
- **Anti-forja do arquivo de workflow** (definição do merge ref em `pull_request`): P2 herdado —
  `t_9c23e7de`; não é verificável por dry-run local.
- **Re-execução do GATE 2 no PR #124 depois deste parecer entrar na `main`:** o workflow dispara
  em `opened`/`synchronize`/`reopened`/`ready_for_review`/`labeled`/`unlabeled`/`edited`; após o
  merge do PR docs-only deste parecer é preciso re-disparar o check no #124 (evento `edited` ou
  `gh run rerun` do job) para o `GATE 2 — parecer @sec` ler este parecer na `main`.

## Checklist de release

- [x] Diff = 1 commit em branch `ci/gate2-no-self-review-t_e3f23a2e`; sem `package.json`/lock (sem bump — `ci`/`fix`).
- [x] `CHANGELOG.md` `[Unreleased]` › `Security` preenchido (sem bump de versão).
- [x] CI do head: 10 SUCCESS + 2 SKIPPED + `GATE 2` FAIL por design (fecha com este parecer na `main`).
- [x] Merge **squash** na `main` (GATE 2 do PO); rollback: `git revert <squash>` em PR de revert com `Refs #113` (o diff não toca `dist/`/runtime).
- [x] Condições de merge: (1) `#114` também precisa entrar — a classe só fecha com os dois; (2) quem mergear por último entre `#114` e `#124` resolve o conflito de uma linha no `CHANGELOG.md`; (3) após este parecer na `main`, re-disparar o `GATE 2` do `#124` (e do `#114`, se ainda aberto).
- [x] Pós-merge: executar `t_3625ab93` (`cms`+`schemas`), `t_9c23e7de` (P2 workflow), `t_8a08040f`, `t_1f386a0d`, `t_b2ca52de`.

## Referências

- Card `t_e3f23a2e` · Issue `estudemarxismo/site#113` · PR `estudemarxismo/site#124` (head `05c4b89`)
- Parecer `docs/reviews/gate2-base-ref-review.md` (PR `#115` — P1 que este PR fecha)
- `docs/runbooks/gate2-review-check.md` · `scripts/check-gate2-review.mjs` · `CHANGELOG.md`
- Ruleset `protege-main` (`id 30040966`): `GATE 2 — parecer @sec` em `required_status_checks`; bypass `OrganizationAdmin`
- Cards de pendência: `t_3625ab93` (cms/schemas) · `t_9c23e7de` (P2 workflow) · `t_8a08040f` (S3) · `t_1f386a0d` (S1/S4) · `t_b2ca52de` (S2)
- Evidência de repro do revisor (scratch, fora do repo): `ed-run.sh`, `ed-neighbours.sh`/`ed-neighbours2.sh`, `old-script.mjs`, `new-script.mjs`
