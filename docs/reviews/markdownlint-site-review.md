---
feature: markdownlint-site
issue: "#107"
pr: "#130"
range: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519..aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b
head: aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b
reviewed_at: 2026-12-25T22:40:00-03:00
verdict: APROVADO
rounds: 3
risco_efetivo: baixo
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 7
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados:
  - achado: "A6 [SUGESTÃO] (parecer pipeline-conteudo) — critério markdownlint não reproduzível no site (sem config/gate)"
    commit: bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
    teste: "npm run lint:md (rodada 1: 296 issues/19 arquivos = passivo; rodada 2: 0 issues/70 arquivos); política espelhada do cms"
  - achado: "A7 [SUGESTÃO] (parecer pipeline-conteudo) — verify-spec-evidence.mjs citado na spec §8 (script inexistente)"
    commit: bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
    teste: "docs/specs/pipeline-conteudo.md:449 sem a citação; git ls-files filtrado por verify-spec = vazio em site e cms"
  - achado: "S5 [SUGESTÃO] (rodada 1) — DT-001 dizia que o --fix deixava 7× MD040 (eram 5 MD040 + MD036 + MD056)"
    commit: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519
    teste: "DT-001 reescrita (docs/planning/dividas-tecnicas.md:12-22): o texto do '7× MD040' não existe mais; passivo zerado no #119 (npm run lint:md = 0 issues/70 arquivos)"
  - achado: "S2 [SUGESTÃO] (rodada 1) — handoff t_cb8dbf30 sem Accuracy Score / metadata.commit / contagem de checks"
    commit: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519
    teste: "tratado como contrato de handoff no card t_8a08040f (skill kanban-team-tracking + scripts/handoff-facts.sh); sem mudança de código"
  - achado: "DT-001 (rodada 1, gate diferido) — instrumentar npm run lint:md no job quality do ci.yml e no .husky/pre-commit"
    commit: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519
    teste: "ci.yml:371-372 (job quality, if full == 'true') + .husky/pre-commit:27; CI run 51870453077, job 160366213923: 'Linting: 70 files' · 'Summary: 0 issues in 0 files'"
  - achado: "S1 [SUGESTÃO] (rodada 1) — npm run lint:md <arquivo> não restringe o escopo (args posicionais somam ao globs)"
    commit: aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b
    teste: "npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md => Linting: 2 files · 0 issues; lint:md -- docs/specs/pipeline-conteudo.md => Linting: 70 files (globs somam); controle negativo em git archive: --no-globs de 1 arquivo com defeito => 2 issues em 1 arquivo"
  - achado: "S4 [SUGESTÃO] (rodada 1) — decidir pin do CLI (npx -y vs devDependency + --no-install) e registrar na DT-001"
    commit: aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b
    teste: "DT-001 (docs/planning/dividas-tecnicas.md:23) registra manter npx -y markdownlint-cli2@0.24.2 (paridade cms), risco residual e gatilho; cms/package.json:29 ainda é npx -y (gatilho não disparado)"
---

# Review `@sec` — `markdownlint-site` (site) — PR #130 — rodada 3 (S1/S4 do parecer `markdownlint-site`)

- **Card de origem:** `t_a120464a` (rodada 3 do parecer `markdownlint-site` sobre o PR `#130`) · **Issue:** `#107` · **PR:** `estudemarxismo/site#130` (`ci/markdownlint-site-consolidado` ← `ci/lint-md-scope-pin-t_068f0dd6`, empilhado sobre o `#128`)
- **Spec:** `docs/specs/pipeline-conteudo.md` (§8 — critério `Lint de Markdown`, linha 449) · **DT:** `docs/planning/dividas-tecnicas.md` (DT-001)
- **Head congelado:** `aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b` (`ci(lint): lint:md:file (--no-globs) + decisão de pin do CLI (S1/S4 do parecer markdownlint-site)`)
- **Base congelada / merge-base:** `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` (head do PR `#128`, branch `ci/markdownlint-site-consolidado` = base do `#130`; `origin/main` = `d7a5ea9…`, ainda sem o `#128`)
- **Range congelado:** `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519..aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b` — **1 commit**, **5 arquivos**, +19/−5
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 3 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, 7 `[SUGESTÃO]` abertas (S3, S6, S7, S8, S9 carregadas + S10, S11 novas; **S1 e S4 fechados** neste range). Nada bloqueia o merge.
- **Estado do PR no veredito (25/12/2026 22:40 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: CLEAN`; `headRefOid=aa46196`; base `ci/markdownlint-site-consolidado`; **`gh pr checks 130` → `no checks reported`** — nenhum workflow dispara em PR com base ≠ `main` (`ci.yml`, `security.yml`, `gate2-review.yml`, `preview.yml`: `pull_request: branches: [main]`); o CI roda quando o `#130` for re-apontado para `main` (o GitHub re-aponta ao apagar a branch base, pós-merge do `#128`).
- **Por que rodada 3:** o card pedia "rodada 2", mas a card irmã `t_b559ed97` já publicou a rodada 2 (head `5b5ee0bf`, PR `#128`) no PR docs-only `#133` (head `c896499`); a rodada é da feature (`rounds`), não do card — este parecer é a rodada 3 e está empilhado no `#133` (`c896499`).
- **PRs irmãos no momento do veredito:** `#133` (parecer da rodada 2 do `#128`, head `c896499`, OPEN/CLEAN) · `#128` (consolidado markdownlint, head `5b5ee0bf`, `MERGEABLE/BLOCKED` — GATE 2 falha por ausência do parecer na `main`; o `#133` fecha) · `#132` (DT-001 na convenção do PO, empilhado neste branch, head `2192da5`) · `#126`/`#118`/`#115` superseded.
- **Este parecer (PR docs-only) é empilhado no `#133`:** carrega o `gate2-base-ref-review.md` e o `markdownlint-site-review.md` da rodada 2 verbatim + a rodada 3 e a linha do índice atualizada; quando o `#133` entrar, o diff deste PR vira só a rodada 3.

## Resumo executivo (rodada 3)

O PR `#130` fecha os dois achados `[SUGESTÃO]` que sobraram da rodada 1 do parecer `markdownlint-site` — **S1** (escopo por arquivo) e **S4** (pin do CLI) — num commit único (`aa46196`, base `5b5ee0bf` = head do `#128`), **5 arquivos, +19/−5**: `package.json` (+1 script `lint:md:file`), `.markdownlint-cli2.jsonc` (só comentários), `docs/specs/pipeline-conteudo.md:449` (critério §8), `docs/planning/dividas-tecnicas.md:22-23,32` (DT-001) e `CHANGELOG.md:46`.

- **S1 resolvido e reproduzido dos dois lados.** `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` → `Linting: 2 files` · `Summary: 0 issues in 0 files` · exit 0 (o card pedia exatamente 2 arquivos); `npm run lint:md:file -- <3 docs alteradas>` → `Linting: 3 files` · 0 issues. O comportamento antigo está reproduzido no head: `npm run lint:md -- docs/specs/pipeline-conteudo.md` → `Linting: 70 files` (o argumento soma-se ao `globs` `**/*.md`), como o PR descreve. Controle negativo em `git archive` descartável: um `.md` com defeito (MD022 + MD018) passado sozinho → `2 issues in 1 file`, exit 1, e só ele; arquivo limpo → 0 issues; arquivo com defeito **não** passado não é lintado.
- **S4 decidido com risco residual e gatilho acionável.** `docs/planning/dividas-tecnicas.md:23` registra manter `npx -y markdownlint-cli2@0.24.2` (paridade com `estudemarxismo/cms`, sem `devDependency`), o risco residual (resolução/download do registry sem integridade de lockfile) e o gatilho ("se o `cms` migrar para `devDependency` exata + `--no-install`/`npm exec`, espelhar aqui"). O gatilho não está disparado: `estudemarxismo-cms/package.json:29` ainda é `"lint:md": "npx -y markdownlint-cli2@0.24.2"` e o `cms` não tem `markdownlint-cli2` em `devDependencies`. A decisão é defensável no repo: versão exata (0.24.2, estável; `latest` no npm é 0.25.0), mesmo script do irmão, e o `npx` não entra em caminho novo de CI (o gate usa o `lint:md` que já existia).
- **Escopo cirúrgico.** 5 arquivos, todos em `ci` + `docs`: `package.json` +1 linha de script, `.markdownlint-cli2.jsonc` **só comentários** (nenhuma linha não-comentário no diff; config efetivo idêntico — `npm run lint:md` segue 70 files/0 issues), spec §8 numa linha, DT-001 (+3 linhas) e `CHANGELOG.md` (+1 `Changed`). Nenhum arquivo de produto, `package-lock.json` intacto, nenhuma dependência nova.
- **Sem `[BLOQUEANTE]`/`[ALTO]`/`[MÉDIO]`.** Duas `[SUGESTÃO]` novas: **S10** — `lint:md:file` é fail-open (sem args ou com path inexistente: `Linting: 0 files`, exit 0; card `t_2e683727`); **S11** — corpo do PR `#130` sem Accuracy Score e com evidência de checks incorreta (Semgrep "não instrumentado (card `t_XXXXXXXX`)", "CI cobre" sem CI no head; card `t_93a26fef`). As pendências carregadas S3, S6, S7, S8 e S9 seguem com card.
- **CI:** o PR não tem checks no GitHub (`no checks reported`) porque a base é a branch do `#128`, e os workflows só disparam em PR para `main`; rodei a suíte inteira localmente no head (tabela §Checks): tudo verde. Quando o `#128` entrar e o `#130` re-apontar para `main`, o CI roda no mesmo SHA `aa46196`.

**Por que `APROVADO`:** zero achado bloqueante/alto/médio; nenhum segredo; nenhuma mudança de runtime, permissão, dependência ou contrato; S1 e S4 fechados com evidência reproduzida; todos os checks determinísticos verdes no head (execução local — CI indisponível porque a base do PR não é `main`).

## Escopo do diff (rodada 3 — 1 commit, 5 arquivos, +19/−5)

| Arquivo | Δ | O que muda | Verificado |
| :--- | :--- | :--- | :--- |
| `package.json` | +1 | script `lint:md:file` = `npx -y markdownlint-cli2@0.24.2 --no-globs` (`:18`) | JSON válido; `npm run lint:md:file -- <2 arquivos>` → `Linting: 2 files` |
| `.markdownlint-cli2.jsonc` | +13/−4 | **só comentários** (`//`): escopo (args somam aos `globs`), `lint:md:file`/`--no-globs`, nota do pin (DT-001, S1/S4) | diff sem linha não-comentário; `npm run lint:md` = 70 files · 0 issues |
| `docs/specs/pipeline-conteudo.md` | +1/−1 | §8 linha 449: como medir só as docs tocadas (`lint:md:file`) + aviso de que `lint:md -- <arquivo>` não restringe | diff de 1 linha (só a 449); resto da spec intacto |
| `docs/planning/dividas-tecnicas.md` | +3 | DT-001: bullets S1 (`:22`) e S4 (`:23`) + referência ao parecer (`:32`) | linhas 22, 23 e 32; nenhuma outra linha da DT mudou |
| `CHANGELOG.md` | +1 | `[Unreleased]` → `Changed`: escopo por arquivo + decisão de pin (`:46`) | linha 46, sob `### Changed` |

**Escopo cirúrgico:** 5 arquivos = exatamente o que o card `t_068f0dd6` pede ("sem mudança de código fora de `package.json`/docs do cache de lint"); nada removido além das 4 linhas de comentário do config e da linha 449 da spec (substituídas); nenhum arquivo de produto (`src/**`, `public/**`); `package-lock.json` sem diff. **Issue** `#107` no commit (`refs #107` no corpo do commit) e no corpo do PR (`Refs #107`).

## Contrato × card (rodada 3)

| Origem | O que pedia | Verificado no head `aa46196` | Situação |
| :--- | :--- | :--- | :--- |
| **S1** (rodada 1, `t_068f0dd6`) | forma documentada/suportada de lintar só as docs tocadas; critério §8 reproduzível em 1 comando | `npm run lint:md:file -- <2 arquivos>` → `Linting: 2 files` · 0 issues; `lint:md:file -- <3 docs>` → 3 files; `lint:md -- <arquivo>` → 70 files (globs); comentário do config + spec §8 atualizados | **OK** |
| **S1** — opção do card | (1) documentar `--no-globs` **ou** (2) segundo script `lint:md:file` | fez as duas: script novo (`package.json:18`) + nota no `.markdownlint-cli2.jsonc:7-19` | **OK** |
| **S4** (rodada 1, `t_068f0dd6`) | avaliar `devDependency` exata + `--no-install`; se manter `npx -y` por paridade com o `cms`, registrar a decisão na DT-001 | `docs/planning/dividas-tecnicas.md:23`: manter `npx -y markdownlint-cli2@0.24.2` por paridade, com risco residual e gatilho | **OK** — ver observações |
| **Escopo do card** | sem mudança de código fora de `package.json`/docs do cache de lint | 5 arquivos: `package.json`, `.markdownlint-cli2.jsonc`, `docs/planning/dividas-tecnicas.md`, `docs/specs/pipeline-conteudo.md`, `CHANGELOG.md` | **OK** |
| **CHANGELOG** | entrada em `[Unreleased]` | `CHANGELOG.md:46` sob `### Changed` (+1/−0) | **OK** |
| **Issue** | referenciada no commit | corpo do commit: `refs #107`; corpo do PR: `Refs #107` | **OK** |
| **Handoff** (regra do PO) | roteiro de validação + Accuracy Score 0–100 | evidência de checks presente, mas **sem Accuracy Score** e com 2 linhas incorretas na tabela (Semgrep `N/A — não instrumentado (t_XXXXXXXX)`, "CI cobre" num head com 0 checks) | **RESSALVA** — S11 |

## Por que a base é `5b5ee0bf` e não `main`

- O `#130` é **stacked** sobre o `#128` (`ci/markdownlint-site-consolidado`, head `5b5ee0bf`): em 25/12 22:40 UTC-3, `origin/main` = `d7a5ea9` (ainda sem `.markdownlint-cli2.jsonc`/`lint:md`). O range congelado é o do PR (`5b5ee0bf..aa46196`), 1 commit, 5 arquivos — o mesmo que o card fixou.
- `git merge-base --is-ancestor 5b5ee0bf aa46196` = verdadeiro (histórico linear). `git diff 5b5ee0bf..aa46196 --check` = limpo.
- Quando o `#128` entrar (squash na `main`), o GitHub re-aponta o `#130` para `main` (a branch base é apagada); o diff continua o mesmo (árvore idêntica à do `5b5ee0bf`) e CI/GATE 2 passam a rodar. O parecer desta rodada (`pr: "#130"`, `head: aa46196`) é o que fecha o GATE 2 nesse momento.

## Checks determinísticos (rodada 3 — head `aa46196`)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`; worktree `wt-head` no head `aa46196` (`node_modules` do repo principal — `package.json`/`package-lock.json` idênticos à base `5b5ee0bf`); `git archive aa46196` limpo para os controles negativos e para o Trivy (sem `node_modules`, como o CI). Scanners: Semgrep 1.190.0, Gitleaks 8.30.1, Trivy 0.77.0 (DB `UpdatedAt 2026-12-25 19:14:42 UTC`; binário oficial com `sha256` conferido na rodada 2: `a9edb7f1fa8cc1617368dc9012a949448f37e0649f3995028bf15d0915115ceb`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Lint de Markdown (árvore) | `npm run lint:md` → `npx -y markdownlint-cli2@0.24.2` (markdownlint 0.42.2) | exit 0 · **70 files · 0 issues** | `aa46196` |
| Lint de Markdown (**S1 — 2 arquivos**) | `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` | exit 0 · **`Linting: 2 files`** · `0 issues in 0 files` | `aa46196` |
| Lint de Markdown (3 docs alteradas) | `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md docs/specs/pipeline-conteudo.md` | exit 0 · **`Linting: 3 files`** · 0 issues | `aa46196` |
| S1 — comportamento do `lint:md` (soma de globs) | `npm run lint:md -- docs/specs/pipeline-conteudo.md` | exit 0 · **`Linting: 70 files`** (`Finding: … **/*.md …`) — o arg soma-se ao `globs` | `aa46196` |
| S1 — `--no-globs` direto | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/specs/pipeline-conteudo.md` | exit 0 · **`Linting: 1 file`** · 0 issues | `aa46196` |
| S1 — controle negativo (arquivo com defeito) | `npx -y markdownlint-cli2@0.24.2 --no-globs probe-bad.md` (em `git archive`) | **exit 1 · 2 issues em 1 arquivo** (MD022 + MD018) — só o arquivo passado | `aa46196` |
| S1 — controle negativo (bom + defeituoso) | `npx -y markdownlint-cli2@0.24.2 --no-globs probe-good.md probe-bad.md` | **exit 1 · `Linting: 2 files` · 2 issues em 1 arquivo**; o bom não gera ruído | `aa46196` |
| S1 — arquivo limpo isolado | `npx -y markdownlint-cli2@0.24.2 --no-globs probe-good.md` | exit 0 · `Linting: 1 file` · 0 issues | `aa46196` |
| S1 — diretório como argumento | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/specs` | exit 0 · **`Linting: 4 files`** · 0 issues (recursivo) | `aa46196` |
| S1 — sem args / path inexistente | `npm run lint:md:file` (sem args) e `--no-globs nao-existe.md` | **exit 0** · `Linting: 0 files` · `0 issues` — fail-open (**S10**, card `t_2e683727`) | `aa46196` |
| S1 — opção existe no 0.24.2 | `npx -y markdownlint-cli2@0.24.2 --help` | `--no-globs  ignores the "globs" property if present in the top-level options object` | `aa46196` |
| `package.json` | `JSON.parse(package.json)` (Node) | JSON válido · `scripts['lint:md:file'] = 'npx -y markdownlint-cli2@0.24.2 --no-globs'` | `aa46196` |
| `.markdownlint-cli2.jsonc` só comentários | `git diff 5b5ee0b..aa46196 -- .markdownlint-cli2.jsonc` (linhas não-`//` = 0) | +13/−4, todas `//`; config efetivo idêntico (`lint:md` = 70 files · 0 issues) | `aa46196` |
| `package-lock.json` intacto | `git diff --stat 5b5ee0b..aa46196 -- package-lock.json` | vazio | `aa46196` |
| Whitespace | `git diff 5b5ee0b..aa46196 --check` | exit 0 · sem achados | `aa46196` |
| Lint (ESLint) | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `aa46196` |
| Check | `npx astro check` · astro 7.4.14 + @astrojs/check 0.9.12 + TS 6.0.3 | exit 0 · **184 arquivos: 0 errors / 0 warnings / 0 hints** | `aa46196` |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos · 362 passed · 2 skipped (364)** | `aa46196` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `aa46196` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 5b5ee0b .` · **1.190.0** | exit 0 · **54 regras em 5 arquivos (diff-aware) · 0 findings** | `aa46196` (base `5b5ee0b`) |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json --output … .` · **0.77.0** (em `git archive aa46196`, sem `node_modules`) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `aa46196` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=5b5ee0b..aa46196` · **8.30.1** | exit 0 · **1 commit · ~4,07 KB · no leaks found** | `aa46196` |
| Gitleaks (cumulativo da stack) | `gitleaks detect … --log-opts=d7a5ea9..aa46196` · 8.30.1 | exit 0 · **2 commits · ~13,91 KB · no leaks found** | `aa46196` |
| Paridade `cms` (S4) | `grep -n markdownlint estudemarxismo-cms/package.json` | `package.json:29: "lint:md": "npx -y markdownlint-cli2@0.24.2"` · sem `devDependency` → gatilho S4 não disparado | `cms@33a3963` |
| Versão do CLI | `npm view markdownlint-cli2@0.24.2 version` · `npm view markdownlint-cli2 dist-tags` | `0.24.2` existe (estável); `latest: 0.25.0` (não bumpamos: paridade com o `cms`) | `aa46196` |
| CI (`gh pr checks 130`) | — | **`no checks reported`** — base `ci/markdownlint-site-consolidado` ≠ `main`; workflows disparam só em PR para `main` | `aa46196` |
| A11y/E2E | `npm run test:e2e` | N/A local — diff não toca UI/rota; CI do `#128` (mesma árvore + o commit) passou `E2E & A11y` nos shards 1/2 e 2/2 | `aa46196` |
| Lighthouse | Lighthouse CI (mobile) | N/A local — diff não toca página; CI do `#128` PASS | `aa46196` |
| `lint:md` do próprio parecer | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/reviews/markdownlint-site-review.md docs/reviews/README.md` (config do head `aa46196` como untracked) | exit 0 · **`Linting: 2 files`** · 0 issues | commit do parecer |
| Gate parser (dry-run) | `node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 130 --base 5b5ee0bf --head aa46196 --author opedropontes --mode report --target HEAD` (no commit do parecer) | `✅ Parecer APROVADO localizado — docs/reviews/markdownlint-site-review.md (head aa46196cf542 = head do PR)` | commit do parecer |

> **Nota do Trivy (transparência):** rodado no worktree `wt-head` (com `node_modules` copiado), o Trivy acusa **1 HIGH de configuração** em `node_modules/yaml-language-server/Dockerfile` (`DS-0002`, user root) — é artefato não versionado de dependência de desenvolvimento, fora da árvore do repo e ausente no CI; repetido em `git archive aa46196` limpo (como o CI faz): exit 0, 1 target, 0 findings.

### Rodada 2 — checks (head `5b5ee0b`, histórico)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`,
`npm 11.6.2`; worktree `wt-head` no head `5b5ee0b`; `node_modules` = junction do repo principal
(`package.json`/`package-lock.json` idênticos à `main` — o PR só acrescenta 1 script). Scanners
rodados por mim no head; Semgrep 1.190.0, Gitleaks 8.30.1, Trivy 0.77.0 (binário oficial do release
com `sha256` conferido: `a9edb7f1fa8cc1617368dc9012a949448f37e0649f3995028bf15d0915115ceb`; DB
`UpdatedAt 2026-12-25 19:14:42 UTC`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Lint de Markdown (árvore) | `npm run lint:md` → `npx -y markdownlint-cli2@0.24.2` (markdownlint 0.42.2) | exit 0 · **70 files · 0 issues** | `5b5ee0b` |
| Lint de Markdown (arquivo isolado) | `npx -y markdownlint-cli2@0.24.2 --no-globs .markdownlint-cli2.jsonc` | exit 0 · **1 file · 0 issues** | `5b5ee0b` |
| Lint (ESLint) | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `5b5ee0b` |
| Check | `npx astro check` · astro 7.4.14 + @astrojs/check 0.9.12 + TS 6.0.3 | exit 0 · **184 arquivos: 0 errors / 0 warnings / 0 hints** | `5b5ee0b` |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos · 362 passed · 2 skipped (364)** | `5b5ee0b` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `5b5ee0b` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit d7a5ea9 .` · **1.190.0** | exit 0 · **92 regras em 8 arquivos (diff-aware) · 0 findings** | `5b5ee0b` (base `d7a5ea9`) |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json --output trivy-fs-report.json .` · **0.77.0** | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `5b5ee0b` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=d7a5ea9..5b5ee0b` · **8.30.1** | exit 0 · **1 commit · ~9,84 KB · no leaks found** | `5b5ee0b` |
| YAML do workflow | `yaml.safe_load('.github/workflows/ci.yml')` (PyYAML `py -3`) | válido · jobs `scope, content, quality, e2e, lighthouse, smoke` · `quality` 11 steps, com `Lint de Markdown (markdownlint-cli2)` · `if: needs.scope.outputs.full == 'true'` | `5b5ee0b` |
| Classificador (content-only) | `printf 'src/content/glossario/pt-br/acumulacao.md'` → `node scripts/ci/classify-scope.mjs` | `content` (faixa content-only não mudou); `.markdownlint-cli2.jsonc` → `code` | `5b5ee0b` |
| Escopo do gate (CI) | log do job `Escopo do gate` (`160366142848`, run `51870453077`) | `::notice::Escopo do gate: full=true content_only=false (PR com código — suíte integral)` | `5b5ee0b` |
| Log do job `Qualidade & Segurança` | `gh run view --job 160366213923 --log` (run `51870453077`) | passo `Lint de Markdown (markdownlint-cli2)`: `Linting: 70 files` · `Summary: 0 issues in 0 files` | `5b5ee0b` |
| CI (`gh pr checks 128`) | todos os checks no head `5b5ee0b` | **14 checks: 11 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke pós-merge`) · **1 FAILURE** (`GATE 2 — parecer @sec` — esperado: ausência de parecer p/ o head; este parecer é que fecha) | `5b5ee0b` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` e `(2/2)` (run `51870453077`) | PASS · diff não toca UI (local N/A) | `5b5ee0b` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51870453077`) | PASS · diff não toca página | `5b5ee0b` |
| Consolidação `#116`+`#120` | `git diff --name-status d7a5ea9 5b5ee0b` · `git diff 691d46f 5b5ee0b -- <arquivos>` · `git diff bcad9a0 5b5ee0b -- .markdownlint-cli2.jsonc` | 8 arquivos; 5 byte-idênticos ao `#120`; `ci.yml` = main +7 linhas; spec = main +1/−1; `CHANGELOG` = main +4 = união exata de `#116` + `#120`; config = `#120` (+ o ignore do RELATORIO vs `#116`) | `5b5ee0b` |

### Rodada 1 — checks (head `bcad9a0`, histórico)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`,
`npm 11.6.2`; worktree `wt-head` no head `bcad9a0`; `node_modules` = junction do repo principal
(mesmo `package.json`/`package-lock.json`; o head só muda o `scripts` do `package.json`). Scanners
rodados por mim no head; Trivy 0.77.0 (DB `UpdatedAt 2026-12-25 19:14:42 UTC`), Gitleaks 8.30.1,
Semgrep 1.190.0.

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **44 arquivos / 325 passed / 2 skipped (327)** | `bcad9a0` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `bcad9a0` |
| Check | `npx astro check` · astro 7.4.14 + @astrojs/check 0.9.12 | exit 0 · **181 arquivos: 0 erros / 0 warnings / 0 hints** | `bcad9a0` |
| Lint de Markdown (árvore) | `npm run lint:md` · markdownlint-cli2 0.24.2 (markdownlint 0.42.2) | exit 1 · **296 issues em 19 arquivos** — passivo pré-existente = o número da DT-001 | `bcad9a0` |
| Lint de Markdown (docs tocadas) | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/planning/dividas-tecnicas.md docs/specs/pipeline-conteudo.md` | exit 0 · **2 arquivos · 0 issues** | `bcad9a0` |
| Lint de Markdown (CHANGELOG) | `npx -y markdownlint-cli2@0.24.2 --no-globs CHANGELOG.md` | exit 1 · **41 issues** no head = **41** na base (`6a22d02`) — 0 novos (linhas deslocadas +3) | `bcad9a0` |
| `--fix` (claim da DT-001) | `markdownlint-cli2@0.24.2 --fix` em `git archive` descartável do head | **296 → 7 issues** (5× MD040 + 1× MD036 + 1× MD056, 5 arquivos — ver S5); `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` +101 linhas | `bcad9a0` |
| Paridade com o `cms` | comparador próprio (JSONC sem comentários) site × `estudemarxismo-cms` | `config` igual · `globs` igual · `ignores` +`.astro/**` | `bcad9a0` |
| `npm audit` | CI job `Qualidade & Segurança` (run `51862521903`) | `npm audit --audit-level=high` → **0 vulnerabilidades**; `npm audit signatures` ok | `bcad9a0` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · **1.190.0** | exit 0 · **54 regras em 5 arquivos (diff-aware) · 0 findings**; CI (`security.yml`) PASS (1145 regras, 0 findings na base comparada) | `bcad9a0` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json .` · **0.77.0** | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig**; CI PASS | `bcad9a0` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..bcad9a0` · **8.30.1** | exit 0 · **1 commit · ~7,66 KB · no leaks found**; CI PASS | `bcad9a0` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` e `(2/2)` (run `51862521903`) | PASS · diff não toca UI (local N/A) | `bcad9a0` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51862521903`) | PASS · diff não toca página | `bcad9a0` |
| CI (`gh pr checks 116`) | todos os checks no head `bcad9a0` | **12 checks: 9 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke`) · **1 FAILURE** (`GATE 2 — parecer @sec` — esperado: ausência de parecer p/ o head) | `bcad9a0` |
| Log do GATE 2 | `gh run view --job 160340576354 --log` (run `51862521877`) | `❌ Sem parecer APROVADO cobrindo este head` · `RESULT: FAIL (exit 1)` | `bcad9a0` |
| Log do job `Qualidade & Segurança` | `gh run view --job 160340649596 --log` (run `51862521903`) | `npm ci` 0 vulns · `check-shared-pin` ok · `npm audit` 0 · `lint` · `astro check` 181/0/0/0 · `npm test` 44/325/2 skipped | `bcad9a0` |

## Rodadas

### Rodada 3 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 2 novas `[SUGESTÃO]` (S10–S11) · S1 e S4 fechados

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` — **fechado** | `package.json:18` · `.markdownlint-cli2.jsonc:7-19` · `docs/specs/pipeline-conteudo.md:449` | Antes: `npm run lint:md -- <arquivo>` linta a árvore inteira (o arg soma-se ao `globs`). Depois: `npm run lint:md:file -- <arquivos>` (`--no-globs`) linta só os arquivos dados | `lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` → `Linting: 2 files` · 0 issues; `lint:md -- docs/specs/pipeline-conteudo.md` → `Linting: 70 files`; controle negativo: `--no-globs` de 1 arquivo com defeito → 2 issues em 1 arquivo | fechado em `aa46196` |
| S4 | `[SUGESTÃO]` — **fechado** | `docs/planning/dividas-tecnicas.md:23` | Antes: decisão de pin pendente (avaliar `devDependency` + `--no-install` ou registrar manter). Depois: mantém `npx -y markdownlint-cli2@0.24.2` por paridade com o `cms`, com risco residual e gatilho (mirror do `cms` se ele migrar para `devDependency` + `--no-install`) | `cms package.json:29` ainda é `npx -y`; `cms` sem `devDependency`; `0.24.2` é estável (`latest` 0.25.0) | fechado em `aa46196` |
| S10 | `[SUGESTÃO]` | `package.json:18` | `lint:md:file` é **fail-open**: sem args ou com path inexistente o markdownlint-cli2 roda `Linting: 0 files` e sai **0** (`0 issues`) — script de lint que "passa" sem lintar nada; não é usado pelo CI/husky (esses usam `lint:md`), então o impacto é local/docs | `npm run lint:md:file` → exit 0 · `Linting: 0 files`; `--no-globs nao-existe.md` → idem | card `t_2e683727` |
| S11 | `[SUGESTÃO]` | PR `#130` (corpo) · handoff `t_068f0dd6` | Corpo do PR **sem Accuracy Score 0–100** (reincidência do S9) e tabela de checks com 2 erros: `Semgrep — N/A — não instrumentado neste repo (card t_XXXXXXXX)` (falso: `security.yml` tem o job Semgrep 1.190.0; placeholder não é card) e `(CI cobre)` para testes/eslint/check num head com **0 checks** (base ≠ `main`) | `gh pr view 130 --json body` com `grep -ic accuracy` = 0; linha 51 da tabela; `gh pr checks 130` → `no checks reported` | card `t_93a26fef` |

**Pendências carregadas (não fechadas neste range):** S3 (`t_7fe2070e` — a correção está no PR `#132`, empilhado neste branch, head `2192da5`: `docs/planning/dividas-tecnicas.md` na convenção do PO; fora do range); S6 e S7 (`t_fd6428d6`); S8 (`t_27f2d33e`); S9 (`t_0617e5b9`). **Fechados nesta rodada:** S1 e S4 (commit `aa46196`). **Fechados anteriormente:** S2 (`t_8a08040f`), S5, A6, A7 e o gate da DT-001.

#### Observações (rodada 3 — não são achados)

- **`.markdownlint-cli2.jsonc:13-15` cita "DT-001, S1/S4"** na frase do pin do CLI: o pin é o S4, o S1 é o escopo — referência agrupada aos dois achados do parecer, sem impacto.
- **DT-001 `:23` diz "no husky (com `node_modules` presente)"**: o hook chama `npm run lint:md`, que é `npx -y …` (não depende de `node_modules` para o markdownlint-cli2); a menção descreve o ambiente de dev (o hook só existe com deps instaladas). Sem impacto.
- **DT-001 `:32` aponta `docs/reviews/markdownlint-site-review.md`**, que ainda não está na `main` — entra com o PR docs-only do parecer (`#133`/este). Transitório; a referência fica correta quando o parecer entrar.
- **O `#130` não tem CI no GitHub** por ser empilhado (base ≠ `main`); o CI roda no retarget. Registrado no estado do PR e coberto por execução local do revisor.
- **O `CHANGELOG.md:46` não cita `#107`** (cita o card `t_068f0dd6` e o parecer) — as entradas vizinhas citam `#107`; é rastreável pelo card e pelo parecer.

> **Rodada 2 (histórico) — head `5b5ee0bf` (PR `#128`):** conteúdo da rodada 2 preservado verbatim abaixo (veredito `APROVADO`, 7 `[SUGESTÃO]` abertas; parecer original no PR docs-only `#133`).

### Rodada 2 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 4 novas `[SUGESTÃO]` (S6–S9)

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S6 | `[SUGESTÃO]` | `docs/planning/dividas-tecnicas.md:9,19` | A DT-001 fecha como "Resolvida (PRs #119 + #120)" e nomeia "Gate — PR de código [#120]" — mas o `#120` será fechado **superseded** (não mergeado) por este PR `#128`; depois do merge a DT aponta como resolvedor do gate um PR que nunca entrou | `gh pr view 120` → OPEN; corpo do `#128`: "Supersede #116 e #120"; diff da DT contra `d7a5ea9` = novo arquivo | card `t_fd6428d6` |
| S7 | `[SUGESTÃO]` | `CHANGELOG.md:38` | A entrada **Added** (do `#116`) fecha com "O **gate** ... e o passivo pré-existente (296 issues em 19 arquivos sob a política) ficam registrados em ... (DT-001)" — redigida quando o gate estava diferido; convive em `[Unreleased]` com a **Changed** (`:45`) que diz gate instrumentado e passivo zerado. A união é exata (4 linhas distintas), mas a leitura conjunta fica contraditória | `CHANGELOG.md:38,45-46`; diff vs `main` = +4/−0; conjunto de linhas adicionadas = união idêntica de `#116` (2) + `#120` (2) | card `t_fd6428d6` |
| S8 | `[SUGESTÃO]` | `.github/workflows/ci.yml:293` · `.markdownlint-cli2.jsonc:45` | O gate `lint:md` só roda no job `quality`, que tem `if: needs.scope.outputs.full == 'true'` — então PR **content-only** não passa pelo markdownlint; 30 `.md` de `src/content/glossario/pt-br/` estão no glob `**/*.md` (não ignorados) e o classificador devolve `content` para eles. Não quebra a faixa (o `if:` e o classificador não mudaram; a spec manda content-only sem lint) — é lacuna de cobertura do gate, a decidir | `node scripts/ci/classify-scope.mjs` com `src/content/glossario/pt-br/acumulacao.md` ⇒ `content`; `git ls-files '*.md'` = 72 = 70 lintados + 2 ignores (`AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`) | card `t_27f2d33e` |
| S9 | `[SUGESTÃO]` | PR `#128` (corpo) · handoff `t_53fe9072` | **Accuracy Score 0–100 ausente** no corpo do PR `#128` (regra do PO 22/12/2026); o corpo traz Issue (`Refs #107`), a tabela "Evidência de checks" (comando → resultado) e o plano de rollback — só o score falta. Reincidência do S2 (classe já instrumentada em `t_8a08040f`) | `gh pr view 128 --json body` com `grep -c accuracy` = 0; corpo com 3592 bytes | card `t_0617e5b9` |

**Pendências da rodada 1 (carregadas, não fechadas neste range):** S1 e S4 seguem abertas com o PR
`#130` empilhado neste branch (`t_068f0dd6` — `lint:md:file --no-globs` + decisão de pin do CLI);
S3 segue aberta (`t_7fe2070e` — DT-001 fora da convenção do PO). **Fechados entre as rodadas:** S2
(contrato de handoff, `t_8a08040f`) e S5 (o texto do "7× MD040" sumiu com a reescrita da DT-001).

#### Observações (rodada 2 — não são achados)

- **`npx -y markdownlint-cli2@0.24.2` continua no script** (`package.json:17`), agora chamado por um
  check obrigatório (`quality`) e pelo hook local. É a mesma escolha do `cms`; a decisão de manter
  (com risco residual e gatilho de revisão) está registrada no PR `#130` / DT-001 — ver S4.
- **`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` em `ignores`** (`.markdownlint-cli2.jsonc:57`):
  referência histórica; o `--fix` reformataria ~100 linhas. Documentado na DT-001 e no `CHANGELOG`;
  reformatar depois = remover a linha do `ignores` e rodar `--fix`.
- **`AGENTS.md` em `ignores`** — igual ao `cms`; regra do repositório, não omissão.
- **`.husky/pre-commit` é `100644`** (igual à base) — o husky v9 executa o hook pelo wrapper
  `.husky/_`, não pelo bit de execução; não é mudança deste PR.
- **Spec §8 (linha 449):** o critério agora aponta `npm run lint:md` + `.markdownlint-cli2.jsonc` e a
  nota A7/DT-002/DT-001; o critério é reproduzível (árvore = 0 issues).

> **Rodada 1 (histórico) — head `bcad9a0` (`#116`):** conteúdo da rodada 1 preservado verbatim
> abaixo (veredito `APROVADO`, 5 `[SUGESTÃO]`; parecer original nos PRs docs-only `#118`/`#126`).

### Rodada 1 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 5 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `.markdownlint-cli2.jsonc:45` · `docs/specs/pipeline-conteudo.md:448` · `package.json` (`lint:md`) | Com `"globs": ["**/*.md"]` no config, `npm run lint:md <arquivo>` **soma** o argumento aos globs e linta a árvore inteira (296 issues): o critério "0 issues nas docs tocadas" não é medível só com `npm run lint:md <path>` — precisa de `--no-globs` | reprodução abaixo (3 comandos) · card `t_068f0dd6` |
| S2 | `[SUGESTÃO]` | handoff `t_cb8dbf30` (run `771`) · corpo do PR #116 | **Accuracy Score 0–100 ausente** (regra do PO 22/12/2026); metadata do run só tem `worker_session_id` (sem `commit`); o resumo diz "CI 10 PASS" mas `gh pr checks 116` tem **9 SUCCESS** (12 checks: 9/2/1) | `grep -ic accuracy` no body = 0; `gh pr checks 116 --json` · card `t_8a08040f` (escopo somado via comentário) |
| S3 | `[SUGESTÃO]` | `docs/planning/dividas-tecnicas.md:7-10,16-18` | DT-001 não traz todos os campos da convenção do PO: sem **módulo**; estado "Aberta" em vez de `aberta`/`em_pagamento`/`quitada`; sem **gatilho objetivo de pagamento** nomeado (há "Critério de pronto" e "Ordem") | linhas citadas × regra "Dívida técnica registrada" (22/12/2026) · card `t_7fe2070e` |
| S4 | `[SUGESTÃO]` | `package.json:17` · `.markdownlint-cli2.jsonc:6-7` | `lint:md` = `npx -y markdownlint-cli2@0.24.2`: versão exata (ok), mas **baixa e executa do npm a cada invocação** (sem integridade de lockfile). Igual ao `cms` e ao comando da spec; na DT-001 (gate em `ci.yml`/husky), avaliar `devDependency` exata + `npx --no-install` — ou registrar a decisão de manter | `package.json` do `site` × `estudemarxismo-cms/package.json:29` · card `t_068f0dd6` |
| S5 | `[SUGESTÃO]` | `docs/planning/dividas-tecnicas.md:14` | A DT-001 (e o card `t_beb0b5bf`) dizem que o `--fix` deixa "7× `MD040`"; na verdade deixa **7 issues em 5 arquivos: 5× MD040 + 1× MD036 (`CHANGELOG.md:10`) + 1× MD056 (`docs/RECONSTRUCAO.md:65`)**. O `--fix` fecha 289 das 296 (296 → 7), mas 2 dos 7 restantes não são MD040 — quem for limpar (DT-001) será surpreendido | `--fix` em `git archive` do head → `after.txt` (ver §S5 abaixo) · card `t_7fe2070e` |

**Nada disso é `[BLOQUEANTE]`/`[ALTO]`/`[MÉDIO]`:** nenhum segredo, nenhum dado pessoal, nenhuma
regressão de comportamento, nenhuma superfície nova de runtime (config de lint + script + docs).

#### S1 — reprodução

No head `bcad9a0` (`wt-head`), com o `.markdownlint-cli2.jsonc` do próprio PR:

```text
$ npx -y markdownlint-cli2@0.24.2 docs/specs/pipeline-conteudo.md
Summary: 296 issues in 19 files            (exit 1 — linta a árvore inteira)

$ npm run lint:md -- docs/specs/pipeline-conteudo.md
Summary: 296 issues in 19 files            (exit 1 — idem)

$ npm run lint:md -- --no-globs docs/specs/pipeline-conteudo.md
Linting: 1 file
Summary: 0 issues in 0 files               (exit 0 — escopo correto)
```

#### S5 — resíduo após `--fix`

`git archive bcad9a0` → diretório descartável em scratch → `npx -y markdownlint-cli2@0.24.2 --fix` →
nova passada: `Summary: 7 issues in 5 files`. Composição:

```text
CHANGELOG.md:10                                  MD036/no-emphasis-as-heading
docs/RECONSTRUCAO.md:65:129                      MD056/table-column-count
docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md:87     MD040/fenced-code-language
docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md:193    MD040/fenced-code-language
docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md:338    MD040/fenced-code-language
docs/UX-RESEARCH-REPORT.md:115                   MD040/fenced-code-language
README.md:83                                     MD040/fenced-code-language
```

### Observações (não são achados)

- **Versão do CLI:** `markdownlint-cli2@0.24.2` é estável e é a mesma do `cms` (paridade deliberada);
  o npm registry já tem `0.25.0` (`npm view markdownlint-cli2 dist-tags`). Não é achado — se subir,
  subir nos dois repos juntos (e registrar na DT-001).
- **`docs/planning/`** é subpasta temática nova (regra do PO: `docs/` em subpastas temáticas) — ok.
- **`ignores` inclui `AGENTS.md`** (igual ao `cms`): regra do repositório, não omissão.

## Fechados

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| A6 `[SUGESTÃO]` (parecer `pipeline-conteudo`) — critério markdownlint não reproduzível no `site` | `bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` | `npm run lint:md` = 296 issues / 19 arquivos (rodada 1, passivo) e **0 issues / 70 arquivos** (rodada 2, pós `#119`); política espelhada do `cms` |
| A7 `[SUGESTÃO]` (parecer `pipeline-conteudo`) — `verify-spec-evidence.mjs` citado na spec §8 | `bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` | `docs/specs/pipeline-conteudo.md:449` sem o critério; `git ls-files` filtrado por `verify-spec` = vazio em `site` e `cms` |
| S5 `[SUGESTÃO]` (rodada 1) — DT-001 dizia que o `--fix` deixava "7× MD040" | `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` | DT-001 reescrita (`docs/planning/dividas-tecnicas.md:12-22`): o texto do "7× MD040" não existe mais; passivo zerado no `#119` |
| S2 `[SUGESTÃO]` (rodada 1) — handoff `t_cb8dbf30` sem Accuracy Score / `metadata.commit` / contagem de checks | `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` | tratado como contrato de handoff no card `t_8a08040f` (skill `kanban-team-tracking` + `scripts/handoff-facts.sh`, testes ok); sem mudança de código |
| DT-001 (rodada 1, gate diferido) — instrumentar `npm run lint:md` no job `quality` do `ci.yml` e no `.husky/pre-commit` | `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` | `ci.yml:371-372` + `.husky/pre-commit:27`; CI run `51870453077` job `160366213923`: `Linting: 70 files` · `Summary: 0 issues in 0 files` |
| S1 `[SUGESTÃO]` (rodada 1) — `npm run lint:md <arquivo>` não restringe o escopo (args somam ao `globs`) | `aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b` | `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` → `Linting: 2 files` · 0 issues; `lint:md -- docs/specs/pipeline-conteudo.md` → `Linting: 70 files` (globs somam); controle negativo em `git archive`: `--no-globs` de 1 arquivo com defeito → 2 issues em 1 arquivo |
| S4 `[SUGESTÃO]` (rodada 1) — decidir pin do CLI (`npx -y` vs `devDependency` + `--no-install`) e registrar na DT-001 | `aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b` | DT-001 (`docs/planning/dividas-tecnicas.md:23`) registra manter `npx -y markdownlint-cli2@0.24.2` (paridade `cms`), risco residual e gatilho; `cms/package.json:29` ainda é `npx -y` (gatilho não disparado) |

> Fecha a rodada com **S1 e S4 fechados** (commit `aa46196`), as 5 pendências carregadas (S3, S6–S9) e 2 novas (S10, S11) — todas `[SUGESTÃO]` com card. O parecer segue `APROVADO`.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S3 | `[SUGESTÃO]` | (rodada 1) DT-001 fora da convenção do PO (módulo, status `aberta`/`em_pagamento`/`quitada`, gatilho objetivo) — fix no PR `#132` (head `2192da5`), empilhado no `#130` | `t_7fe2070e` | `@documentador` |
| S6 | `[SUGESTÃO]` | DT-001 cita o `#120` (será superseded) como PR do gate — apontar `#128` | `t_fd6428d6` | `@documentador` |
| S7 | `[SUGESTÃO]` | `CHANGELOG.md` `Added` (`:38`, do `#116`) fala do gate/passivo como pendentes; harmonizar com a `Changed` | `t_fd6428d6` | `@documentador` |
| S8 | `[SUGESTÃO]` | `lint:md` não roda em PR content-only (`quality` é `if: full`); 30 `.md` de `src/content/glossario` no glob — decidir (rodar no `content`, ignorar `src/content/**` ou aceitar) | `t_27f2d33e` | `@infra` |
| S9 | `[SUGESTÃO]` | PR `#128` sem `Accuracy Score 0–100` (reincidência do S2; contrato de handoff) | `t_0617e5b9` | `@infra` |
| S10 | `[SUGESTÃO]` | `lint:md:file` é fail-open: sem args ou com path inexistente → `Linting: 0 files`, exit 0 (guard no script ou aviso no config/spec §8) | `t_2e683727` | `@infra` |
| S11 | `[SUGESTÃO]` | PR `#130` sem `Accuracy Score 0–100` + evidência de checks incorreta (Semgrep `N/A — não instrumentado (t_XXXXXXXX)`; "(CI cobre)" num head com 0 checks) | `t_93a26fef` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é 1 script, comentários de config e docs (critério §8, DT-001, CHANGELOG). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou beacon novo; o CLI de lint só lê arquivos `.md` do repo; o passo do CI imprime só contagem de arquivos/issues (`70 files`, `0 issues`); portal segue sem cookie/analytics de terceiros (inalterado). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `N/A` | Nenhum armazenamento novo (nenhum artefato ou cache publicado). |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Nenhum dado real no diff; experimentos do revisor só com o conteúdo do próprio repo (`git archive` descartável em scratch; probes sintéticos `probe-bad.md`/`probe-good.md`); nenhuma fixture com dado pessoal. |

## STRIDE

`N/A — risco baixo (triagem sem SIM)`: o PR marca **Não** nas cinco perguntas da triagem (auth,
PII/menor, contrato cross-repo, dinheiro, migração destrutiva) ⇒ `risco_provisorio: baixo` /
`risco_efetivo: baixo`. Superfície: 1 script local (`lint:md:file`) + comentários do config de lint +
docs; nenhum runtime, permissão, segredo, dependência ou contrato alterado; o gate (`quality`/husky,
que chama `lint:md`) e a faixa content-only não mudam.

## Referências

- Spec `docs/specs/pipeline-conteudo.md` (§8, linha 449) · pareceres de origem `docs/reviews/pipeline-conteudo-review.md` (A6/A7) e `docs/reviews/markdownlint-site-review.md` (rodadas 1–2)
- `docs/planning/dividas-tecnicas.md` (DT-001) · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#130` (head `aa46196cf54214a2cb10ae7b36d8c9b3ce1cab7c5b264ca8917bb1068b32300b`; base `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` = `#128`)
- PR `estudemarxismo/site#128` (consolida `#116` = `bcad9a0b`, `#120` = `691d46f8`) · PR `#133` (parecer rodada 2, head `c896499`) · PR `#132` (DT-001 na convenção do PO, head `2192da5`) · `#126`/`#118`/`#115` superseded
- Issue `estudemarxismo/site#107` · cards `t_a120464a`, `t_b559ed97`, `t_068f0dd6`, `t_7fe2070e`, `t_2e683727`, `t_93a26fef`, `t_fd6428d6`, `t_27f2d33e`, `t_0617e5b9`, `t_8a08040f`
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc` e `estudemarxismo-cms/package.json`
