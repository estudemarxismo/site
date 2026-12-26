---
feature: markdownlint-site
issue: "#107"
pr: "#130"
range: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519..67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b
head: 67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b
reviewed_at: 2026-12-25T23:57:00-03:00
verdict: APROVADO
rounds: 5
risco_efetivo: baixo
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 8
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
  - achado: "S8 [SUGESTÃO] (rodada 2) — lint:md não roda em PR content-only; 30 .md de src/content/glossario no glob (o gate parecia cobrir conteúdo nunca lintado)"
    commit: 3caf1027230a2d738093209bc489542099cd7023bc3b7ba30a570ebb1404a695
    teste: "npm run lint:md => Linting: 40 files · 0 issues (era 70; −30 de src/content/**); src/content/** em ignores (.markdownlint-cli2.jsonc:76); classify-scope.mjs segue content nos 30 .md; controle negativo: .md com defeito em src/content/ ignorado (40 files), em docs/ lintado (41 files · exit 1)"
  - achado: "S11 [SUGESTÃO] (rodada 3) — PR #130 sem Accuracy Score + evidência de checks incorreta (Semgrep t_XXXXXXXX; 'CI cobre' num head com 0 checks)"
    commit: "sem commit (edição do corpo do PR #130, card t_93a26fef)"
    teste: "gh pr view 130 --json body: 'Accuracy Score: 96' presente (grep -ic accuracy = 2); 't_XXXXXXXX' = 0; 'CI cobre' = 0"
  - achado: "S10 [SUGESTÃO] (rodada 3) — lint:md:file é fail-open: sem args ou com path inexistente → Linting: 0 files, exit 0"
    commit: 67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b
    teste: "scripts/lint-md-file.mjs: sem args / nao-existe.md / só --fix / mistura ⇒ exit 2; npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md ⇒ Linting: 2 files · 0 issues · exit 0; probe-bad.md (MD022) ⇒ exit 1; tests/unit/lint-md-file.test.ts 4/4"
---

# Review `@sec` — `markdownlint-site` (site) — PR #130 — rodada 5 (S10 fechado: `lint:md:file` fail-closed)

- **Card de origem:** `t_2c09e508` (rodada 5 do parecer `markdownlint-site` sobre o PR `#130`) · **Issue:** `#107` · **PR:** `estudemarxismo/site#130` (`ci/lint-md-scope-pin-t_068f0dd6` ← `ci/markdownlint-site-consolidado` = `#128`)
- **Spec:** `docs/specs/pipeline-conteudo.md` (§8 — critério `Lint de Markdown`, linha 449) · **DT:** `docs/planning/dividas-tecnicas.md` (DT-001; bullets S1/S4 nas linhas 22-23)
- **Head congelado:** `67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b` (`fix(ci): lint:md:file deixa de ser fail-open sem alvo (S10 do parecer markdownlint-site; refs #107)`)
- **Base congelada / merge-base:** `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` (head do PR `#128`; `origin/main` = `d7a5ea9…`, ainda sem `#128`/`#130`)
- **Range congelado:** `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519..67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b` — **2 commits**, **7 arquivos**, +196/−5 (`aa46196` S1/S4 + `67cf310` S10)
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 5 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, 8 `[SUGESTÃO]` abertas (S3, S6, S7, S9, S12, S13 carregadas + S14, S15 novas); **S10 fechado** neste range. Nada bloqueia o merge.
- **Estado do PR no veredito (25/12/2026 23:57 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: CLEAN`; `headRefOid=67cf310`; base `ci/markdownlint-site-consolidado`; **`gh pr checks 130` → `no checks reported`** — base ≠ `main` e todos os workflows disparam só em PR para `main`; o CI roda quando o `#130` for re-apontado para `main` (pós-merge do `#128`).
- **Por que rodada 5:** a rodada 3 (`aa46196`) está no PR docs-only `#135` (head `983bc44`); a rodada 4 (`#137`, head `3caf102`) foi publicada pelo card `t_1d9d6bdd` no PR docs-only `#141` (head `619de2e8`, OPEN/CLEAN); o commit `67cf310` (S10, card `t_2e683727`) mudou o head do `#130` depois da rodada 3 — **novo head ⇒ nova rodada**. A rodada é da **feature** (não do card): este parecer é a rodada 5 e está empilhado no `#141` (`619de2e8`), preservando as rodadas 1–4 verbatim.
- **PRs irmãos no momento do veredito:** `#128` (consolidado markdownlint, head `5b5ee0bf`, `MERGEABLE`) · `#130` (head `67cf310`, `CLEAN`) · `#137` (S8, head `3caf102`, base `ci/lint-md-scope-pin-t_068f0dd6`) · `#133` (parecer rodada 2, head `c896499`, OPEN/CLEAN) · `#135` (parecer rodada 3, head `983bc44`) · `#141` (parecer rodada 4, head `619de2e8`) · `#132` (DT-001 na convenção do PO, head `2192da5`) · `#136` (S6/S7, head `aeee466`) · `#138` (CHANGELOG do #129) · `#139` (PR template com Accuracy Score) · `#129` · `#126`/`#118`/`#115`/`#120`/`#116` superseded.
- **Ordem de merge (o frontmatter casa um `pr` por vez — medido por dry-run do `check-gate2-review.mjs`):** `#133` → `#128` → **este PR (rodada 5: `pr: "#130"`, `head: 67cf310`)** → `#130` → `#141` (atualizado depois deste: merge de `main`, frontmatter de volta para `pr: "#137"` / `head: 3caf102`) → `#137`. Com o doc da rodada 4 na `main` (`pr: "#137"`), `--pr 130 --target HEAD` → `pr=#137 ≠ #130` (não casa); com o doc da rodada 3 (`pr: "#130"`, `head: aa46196`), o head `67cf310` não é coberto (`drift pós-review toca código`). Dry-runs no §Checks.

## Resumo executivo (rodada 5)

O commit `67cf310` fecha o achado **[SUGESTÃO] S10** da rodada 3 — o `lint:md:file` fail-open sem alvo — com um **guard fail-closed** em `scripts/lint-md-file.mjs` (novo, +114 linhas), `package.json` (`lint:md:file` → `node scripts/lint-md-file.mjs`), 4 testes herméticos em `tests/unit/lint-md-file.test.ts` (novo, +53), aviso explícito do contrato no `.markdownlint-cli2.jsonc` e na spec §8, e entrada no `CHANGELOG.md` (`[Unreleased] › Fixed`). O range `5b5ee0bf..67cf310` tem **2 commits** (o `aa46196` da rodada 3 + o `67cf310`), **7 arquivos**, +196/−5.

- **S10 resolvido e reproduzido.** `node scripts/lint-md-file.mjs` (sem args) ⇒ **exit 2** · `nenhum arquivo informado`; `… nao-existe.md` ⇒ **exit 2** · `caminho(s) inexistente(s): nao-existe.md`; `… --fix` (só flag) ⇒ **exit 2**; mistura válido + inexistente ⇒ **exit 2**. Antes (em `aa46196`) o `lint:md:file` saía **0** com `Linting: 0 files` — o verde falso do S10.
- **Caminho feliz intacto.** `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` ⇒ `markdownlint-cli2 v0.24.2 (markdownlint v0.42.2)` · `Linting: 2 files` · `Summary: 0 issues in 0 files` · **exit 0** — delega ao pin `npx -y markdownlint-cli2@0.24.2 --no-globs`.
- **Exit code do CLI propaga.** `.md` com defeito (MD022) em `git archive` descartável ⇒ `Linting: 1 file` · `Summary: 1 issue in 1 file` · **exit 1** (o guard não engole); bom + defeituoso ⇒ `Linting: 2 files` · 1 issue · exit 1; bom isolado ⇒ exit 0.
- **Sem shell, sem injeção.** O guard invoca o `npx` por `spawnSync` com **array de argumentos** (nunca `shell: true`): usa o `npx-cli.js` ao lado do executável do `node` quando existe (Windows) e cai no `npx` do PATH só no POSIX. Nome de arquivo não vira token de shell.
- **Sem dependência nova.** `package-lock.json` intacto (blob `50f21fef…` em `5b5ee0bf` e `67cf310`); `dependencies`/`devDependencies` sem `markdownlint`; o pin `markdownlint-cli2@0.24.2` foi mantido (DT-001 / S4).
- **Testes.** `tests/unit/lint-md-file.test.ts` — 4 casos herméticos (`execFileSync(process.execPath, …)`, todos falham antes do `npx`, sem rede): `Test Files 1 passed (1)` · `Tests 4 passed (4)`. Suíte inteira: **48 files · 366 passed · 2 skipped**.
- **Escopo cirúrgico.** 6 arquivos no commit do S10 (guard + teste + `package.json` + aviso no config + spec §8 + CHANGELOG); nenhum arquivo de produto (`src/**`, `public/**`); `ci.yml`, `.husky/pre-commit` e `scripts/ci/classify-scope.mjs` sem diff no range; `lint:md:file` não é chamado pelo CI nem pelo husky (esses usam `npm run lint:md`).
- **Duas `[SUGESTÃO]` novas:** **S14** — o guard valida **existência** do caminho, não "lintou ≥1 arquivo": alvo existente porém **ignorado** (`AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`; pós-`#137`, `src/content/**`) ainda sai `Linting: 0 files` · exit 0; arquivo não-`.md` existente (`package.json`) sai `Linting: 1 file` · 0 issues · exit 0; diretório (`scripts`) linta `.mjs`/`.sh` como Markdown (10 files · 196 issues · exit 1) — a classe "verde sem lintar nada" não está fechada em todos os gatilhos, e a observação da rodada 4 de que o guard "passa a falhar em `0 files`" não se confirma; **S15** — o corpo do PR `#130` ficou no head anterior (`aa46196`): `Head: aa46196…` na evidência de checks, linha `package.json` afirmando `scripts["lint:md:file"] = "npx -y markdownlint-cli2@0.24.2 --no-globs"` (agora falso), texto sem menção ao guard/S10; a prova do head novo está só no comentário do PR.
- **CI:** o PR não tem checks no GitHub (`no checks reported`) porque a base é a branch do `#128` e os workflows só disparam em PR para `main`; rodei a suíte inteira localmente no head (tabela §Checks): tudo verde.

**Por que `APROVADO`:** zero achado bloqueante/alto/médio; nenhum segredo; nenhuma dependência nova; nenhuma mudança de runtime, permissão ou contrato; S10 fechado com evidência reproduzida dos dois lados (guard exit 2 · delegação exit 0 e exit 1); todos os checks determinísticos verdes no head (execução local — CI indisponível porque a base do PR não é `main`).

## Escopo do diff (rodada 5 — 2 commits, 7 arquivos, +196/−5)

| Arquivo | Δ (range) | O que muda | Verificado |
| :--- | :--- | :--- | :--- |
| `scripts/lint-md-file.mjs` | +114 (novo, `67cf310`) | guard fail-closed: sem arquivo posicional ou com caminho inexistente ⇒ exit 2 antes do CLI; senão delega ao pin `markdownlint-cli2@0.24.2 --no-globs` e propaga o exit code; `spawnSync` sem shell (`npx-cli.js` ao lado do `node` no Windows, fallback POSIX) | probes §Checks; `eslint` exit 0; `shell: true` ausente; `resolveNpx()` resolve neste host (`npx-cli.js: true`) |
| `tests/unit/lint-md-file.test.ts` | +53 (novo, `67cf310`) | 4 casos herméticos do guard: sem args · caminho inexistente · mistura válido + inexistente · só flags | `npx vitest run tests/unit/lint-md-file.test.ts` ⇒ 1 file · 4 passed; suíte 48 files · 366 passed · 2 skipped |
| `package.json` | +1/−1 (`67cf310`; `aa46196` somou `lint:md:file`) | `lint:md:file`: `npx -y markdownlint-cli2@0.24.2 --no-globs` → `node scripts/lint-md-file.mjs` | JSON válido · `scripts['lint:md:file']` = `node scripts/lint-md-file.mjs` · nenhuma dependência nova |
| `.markdownlint-cli2.jsonc` | +22/−4 (`aa46196` + `67cf310`) | só comentário: descrição do `lint:md:file` (`:8-9`), aviso do contrato fail-closed (`:18-25`) e referência a S1/S4 | conteúdo sem comentários idêntico a `5b5ee0bf` (`config`/`globs`/`ignores` iguais, 8 ignores); `npm run lint:md` = 70 files · 0 issues |
| `docs/specs/pipeline-conteudo.md` | +1/−1 (`:449`) | critério §8 passa a dizer que o `lint:md:file` passa pelo guard e exige ≥1 arquivo existente (fail-closed, S10) | linha 449; nenhuma outra linha da spec no range |
| `CHANGELOG.md` | +2 (`:46` do `aa46196` + `:54` do `67cf310`) | `[Unreleased] › Changed` (S1/S4) e `[Unreleased] › Fixed` (S10) | `lint:md` 70 files · 0 issues; texto do `Fixed` confere com o comportamento medido |
| `docs/planning/dividas-tecnicas.md` | +3 (`aa46196`) | DT-001: bullets S1 (escopo ao lintar arquivos) e S4 (pin do CLI) | inalterado desde `aa46196`; a rodada 3 já verificou; texto do S1 segue correto (o script injeta `--no-globs` via guard) |

**Escopo cirúrgico:** o commit `67cf310` toca 6 arquivos = exatamente o que o card `t_2e683727` pede (guard + teste + script no `package.json` + aviso no config/spec + CHANGELOG). Nenhum arquivo de produto (`src/**`, `public/**`); `package-lock.json` sem diff; `ci.yml`/`.husky/pre-commit`/`classify-scope.mjs` sem diff. **Issue** `#107` no corpo do commit (`refs #107`).

## Contrato × card (rodada 5)

| Origem | O que pedia | Verificado no head `67cf310` | Situação |
| :--- | :--- | :--- | :--- |
| **S10** (rodada 3, `t_2e683727`) | `lint:md:file` fail-closed: sem arquivo posicional ou com caminho inexistente ⇒ exit 2 | sem args ⇒ exit 2; `nao-existe.md` ⇒ exit 2; `--fix` ⇒ exit 2; `CHANGELOG.md nao-existe.md` ⇒ exit 2 | **OK** |
| **Card** — caminho feliz | `Linting: 2 files` · `0 issues` · exit 0 | `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` ⇒ `Linting: 2 files` · `0 issues` · exit 0 | **OK** |
| **Card** — issues do CLI propagam | arquivo com defeito ⇒ exit 1 | `probe-bad.md` (MD022) ⇒ exit 1 · `1 issue in 1 file`; bom + defeituoso ⇒ exit 1; bom ⇒ exit 0 | **OK** |
| **Card** — sem dependência nova | pin `markdownlint-cli2@0.24.2`; `package-lock.json` intacto | lockfile sem diff; nenhuma dep com `markdownlint`; `CLI_PKG = 'markdownlint-cli2@0.24.2'` | **OK** |
| **Card** — opção 2 (aviso) | aviso explícito em `.markdownlint-cli2.jsonc` + spec §8 | `.markdownlint-cli2.jsonc:18-25`; `docs/specs/pipeline-conteudo.md:449` | **OK** |
| **Card** — teste | `tests/unit/lint-md-file.test.ts`, 4 casos herméticos | `Tests 4 passed (4)`; hermético (falha antes do `npx`) | **OK** |
| **Card** — gates | `lint:md` · `lint` · `check` · `test` verdes no head | 70 files · 0 issues · eslint 0 · 185 arquivos 0/0/0 · 48 files · 366 passed · 2 skipped (mais `build` exit 0 e `npm audit` 0) | **OK** |
| **Card** — CHANGELOG | entrada em `[Unreleased]` | `CHANGELOG.md:54` (`### Fixed`) | **OK** |
| **Issue** | `refs #107` no commit | corpo do `67cf310`: `refs #107` | **OK** |
| **Corpo do PR `#130`** | refletir o novo head | corpo ainda diz `Head: aa46196…` e `scripts["lint:md:file"] = "npx -y … --no-globs"`; sem menção ao guard | **RESSALVA** — S15 |
| **Observação da rodada 4** | "o guard passa a falhar em `0 files`" | falso: só falha em sem-args/inexistente; alvo existente ignorado segue `Linting: 0 files` · exit 0 | **RESSALVA** — S14 |

## Por que a base é `5b5ee0bf` e não `main`

- O `#130` é **stacked** sobre o `#128` (`ci/markdownlint-site-consolidado`): em 25/12 23:57 UTC-3, `origin/main` = `d7a5ea9` (ainda sem `.markdownlint-cli2.jsonc`/`lint:md`). O range congelado é o do PR (`5b5ee0bf..67cf310`), 2 commits, 7 arquivos — o mesmo que o card fixou.
- `git merge-base --is-ancestor 5b5ee0bf 67cf310` = verdadeiro (histórico linear: `aa46196` → `67cf310`). `git diff 5b5ee0bf..67cf310 --check` = limpo.
- O range contém o commit `aa46196` (S1/S4, já aprovado na rodada 3) **e** o commit novo `67cf310` (S10). O parecer da rodada 3 (`aa46196`) não cobre mais o head: o drift `aa46196..67cf310` toca código (`package.json`, `scripts/lint-md-file.mjs`, `tests/unit/lint-md-file.test.ts`) — é o `drift pós-review toca código` do gate.
- Quando o `#128` e o `#130` entrarem, o GitHub re-aponta o `#137` para `main`; o diff do `#137` continua o mesmo.

## Checks determinísticos (rodada 5 — head `67cf310`)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`; worktree `wt-head` no head `67cf310` (`node_modules` = junction do repo principal — `package.json` difere só em `scripts`, `package-lock.json` idêntico: blob `50f21fef…` nos dois heads); `git archive 67cf310` limpo (sem `node_modules`, como o CI) para os probes e para o Trivy. Scanners: Semgrep 1.190.0, Gitleaks 8.30.1, Trivy 0.77.0 (DB `UpdatedAt 2026-12-25 19:14:42 UTC`; binário oficial com `sha256` conferido na rodada 2: `a9edb7f1fa8cc1617368dc9012a949448f37e0649f3995028bf15d0915115ceb`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| S10 — sem args | `node scripts/lint-md-file.mjs` | **exit 2** · `[lint-md-file] ERRO: nenhum arquivo informado.` | `67cf310` |
| S10 — caminho inexistente | `node scripts/lint-md-file.mjs nao-existe.md` | **exit 2** · `caminho(s) inexistente(s): nao-existe.md` | `67cf310` |
| S10 — só flag | `node scripts/lint-md-file.mjs --fix` | **exit 2** · `nenhum arquivo informado` | `67cf310` |
| S10 — mistura válido + inexistente | `node scripts/lint-md-file.mjs CHANGELOG.md nao-existe.md` | **exit 2** · `caminho(s) inexistente(s): nao-existe.md` | `67cf310` |
| S10 — caminho feliz (`npm run`) | `npm run lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` | exit 0 · `markdownlint-cli2 v0.24.2 (markdownlint v0.42.2)` · **`Linting: 2 files`** · `Summary: 0 issues in 0 files` | `67cf310` |
| S10 — propagação exit 1 | `node scripts/lint-md-file.mjs probe-bad.md` (MD022, em `git archive`) | **exit 1** · `Linting: 1 file` · `Summary: 1 issue in 1 file` | `67cf310` |
| S10 — bom + defeituoso | `node scripts/lint-md-file.mjs probe-good.md probe-bad.md` | **exit 1** · `Linting: 2 files` · `Summary: 1 issue in 1 file` | `67cf310` |
| S10 — bom isolado | `node scripts/lint-md-file.mjs probe-good.md` | exit 0 · `Linting: 1 file` · 0 issues | `67cf310` |
| S10 — diretório com `.md` | `node scripts/lint-md-file.mjs docs/specs` | exit 0 · **`Linting: 4 files`** · 0 issues | `67cf310` |
| **S14** — alvo existente **ignorado** | `node scripts/lint-md-file.mjs AGENTS.md` · `… docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` | **exit 0** · `Linting: 0 files` · `0 issues in 0 files` — guard não detecta | `67cf310` |
| **S14** — arquivo não-`.md` existente | `node scripts/lint-md-file.mjs package.json` | exit 0 · `Linting: 1 file` · 0 issues (lint "verde" de um JSON) | `67cf310` |
| **S14** — diretório sem `.md` | `node scripts/lint-md-file.mjs scripts` | **exit 1** · `Linting: 10 files` · `196 issues in 8 files` (`.mjs`/`.sh` lintados como Markdown) | `67cf310` |
| Lint de Markdown (árvore) | `npm run lint:md` → `npx -y markdownlint-cli2@0.24.2` (markdownlint 0.42.2) | exit 0 · **70 files · 0 issues** | `67cf310` |
| Lint (ESLint) | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `67cf310` |
| Lint (ESLint, arquivos novos) | `npx eslint scripts/lint-md-file.mjs tests/unit/lint-md-file.test.ts` | exit 0 · sem achados | `67cf310` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check 0.9.12 + TS 6.0.3 | exit 0 · **185 arquivos: 0 errors / 0 warnings / 0 hints** | `67cf310` |
| Testes (arquivo novo) | `npx vitest run tests/unit/lint-md-file.test.ts` · vitest 5.1.2 | exit 0 · **1 file · 4 passed** | `67cf310` |
| Testes (suíte) | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **48 arquivos · 366 passed · 2 skipped (368)** | `67cf310` |
| Build | `npm run build` (astro build + pagefind + prune) | exit 0 · `Indexed 2352 words` · `[prune-pagefind-ui] 6/6 bundle(s) … removidos (381.8 KB)` | `67cf310` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `67cf310` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 5b5ee0bf .` · **1.190.0** | exit 0 · **207 regras em 6 arquivos (diff-aware) · 0 findings** | `67cf310` (base `5b5ee0bf`) |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json --output … .` · **0.77.0** (em `git archive 67cf310`, sem `node_modules`) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `67cf310` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=5b5ee0bf..67cf310` · **8.30.1** | exit 0 · **2 commits · ~13,72 KB · no leaks found** | `67cf310` |
| Gitleaks (cumulativo da stack) | `gitleaks detect … --log-opts=d7a5ea9..67cf310` · 8.30.1 | exit 0 · **3 commits · ~23,56 KB · no leaks found** | `67cf310` |
| `npx` resolvido no Windows | `node -e "existsSync(join(dirname(process.execPath),'node_modules','npm','bin','npx-cli.js'))"` | `true` — `resolveNpx()` não cai no erro `exit 2` neste host | `67cf310` |
| `package-lock.json` intacto | `git diff --stat 5b5ee0bf..67cf310 -- package-lock.json` | vazio | `67cf310` |
| Dependências novas | `JSON.parse(package.json)` — `dependencies`/`devDependencies` com `markdownlint` | `[]` (nenhuma) | `67cf310` |
| `.markdownlint-cli2.jsonc` — só comentário | `git diff 5b5ee0bf..67cf310 -- .markdownlint-cli2.jsonc` (linhas não-`//` = 0) | `config`/`globs`/`ignores` idênticos a `5b5ee0bf` | `67cf310` |
| `ci.yml` / husky / classificador | `git diff --stat 5b5ee0bf..67cf310 -- .github/workflows/ci.yml .husky/pre-commit scripts/ci/classify-scope.mjs` + grep `lint:md:file` em `.github/workflows/` | vazio; nenhum workflow chama `lint:md:file` (`ci.yml:372` e `.husky/pre-commit:27` usam `npm run lint:md`) | `67cf310` |
| Whitespace | `git diff 5b5ee0bf..67cf310 --check` | exit 0 · sem achados | `67cf310` |
| Ancestralidade | `git merge-base --is-ancestor 5b5ee0bf 67cf310` | exit 0 (verdadeiro) | `67cf310` |
| CI (`gh pr checks 130`) | — | **`no checks reported`** — base `ci/markdownlint-site-consolidado` ≠ `main`; workflows disparam só em PR para `main` | `67cf310` |
| A11y/E2E | `npm run test:e2e` | N/A local — diff não toca UI/rota (guard de lint + teste + docs); CI do `#128` cobre a árvore | `67cf310` |
| Lighthouse | Lighthouse CI (mobile) | N/A local — diff não toca página; CI do `#128` PASS | `67cf310` |
| `lint:md` do próprio parecer | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/reviews/markdownlint-site-review.md docs/reviews/README.md` (config do head `67cf310` como untracked) | exit 0 · **`Linting: 2 files`** · 0 issues | commit do parecer |
| Gate parser (dry-run) | `node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 130 --base 5b5ee0bf --head 67cf310 --author opedropontes --mode report --target HEAD` (no commit do parecer) | `✅ Parecer APROVADO localizado — docs/reviews/markdownlint-site-review.md (head 67cf310c590a = head do PR)` · `RESULT: PASS (exit 0)` | commit do parecer |
| Gate parser (negativo — doc da rodada 4) | `… --pr 130 --base 5b5ee0bf --head 67cf310 --target 619de2e8` | `docs/reviews/markdownlint-site-review.md — pr=#137 ≠ #130` (não casa) | `619de2e8` |
| Gate parser (negativo — doc da rodada 3) | `… --pr 130 --base 5b5ee0bf --head 67cf310 --target 983bc44` | `drift pós-review toca código: .markdownlint-cli2.jsonc, package.json, scripts/lint-md-file.mjs…` (não casa) | `983bc44` |
| Gate parser (negativo — `#137`) | `… --pr 137 --base aa46196 --head 3caf102 --author opedropontes --target HEAD` (no commit do parecer) | `docs/reviews/markdownlint-site-review.md — pr=#130 ≠ #137` — esperado: quem casa o `#137` é o `#141` (rodada 4) | commit do parecer |

> **Nota do Trivy (transparência):** como nas rodadas anteriores, o Trivy rodou em `git archive 67cf310` limpo (sem `node_modules`), igual ao CI: exit 0, 1 target, 0 findings.

### Rodada 4 — checks (head `3caf102`, histórico)

Ambiente: host do revisor (Windows 11, Git Bash), `git 2.56.1.windows.1`, `node v26.15.1`, `npm 11.6.2`; worktree `wt-head` no head `3caf102` (`node_modules` = junction do repo principal — `package.json`/`package-lock.json` idênticos à base `aa46196`); `git archive 3caf102` limpo para os controles negativos e para o Trivy (sem `node_modules`, como o CI); `git archive aa46196` para o estado anterior. Scanners: Semgrep 1.190.0, Gitleaks 8.30.1, Trivy 0.77.0 (DB `UpdatedAt 2026-12-25 19:14:42 UTC`; binário oficial com `sha256` conferido na rodada 2: `a9edb7f1fa8cc1617368dc9012a949448f37e0649f3995028bf15d0915115ceb`).

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Lint de Markdown (árvore, head) | `npm run lint:md` → `npx -y markdownlint-cli2@0.24.2` (markdownlint 0.42.2) | exit 0 · **40 files · 0 issues** | `3caf102` |
| Lint de Markdown (árvore, base) | `npx -y markdownlint-cli2@0.24.2` em `git archive aa46196` | exit 0 · **70 files · 0 issues** (os 30 de `src/content/**` eram lintados e passavam) | `aa46196` |
| S8 — controle negativo (defeito em `src/content/`) | `.md` com MD022 em `src/content/glossario/pt-br/probe-bad.md` → `npx -y markdownlint-cli2@0.24.2` | exit 0 · **40 files · 0 issues** — ignorado | `3caf102` |
| S8 — controle negativo (filho direto) | `.md` com MD022 em `src/content/probe-bad.md` → `npx -y markdownlint-cli2@0.24.2` | exit 0 · **40 files · 0 issues** — ignorado | `3caf102` |
| S8 — controle positivo (defeito em `docs/`) | `.md` com MD022 em `docs/probe-bad.md` → `npx -y markdownlint-cli2@0.24.2` | **exit 1** · **41 files · 2 issues em 1 arquivo** — lintado | `3caf102` |
| S8 — `--no-globs` em arquivo de conteúdo | `npx -y markdownlint-cli2@0.24.2 --no-globs src/content/glossario/pt-br/acumulacao.md` | exit 0 · **`Linting: 0 files`** (ignorado mesmo explícito) | `3caf102` |
| S8 — `--no-globs` em doc | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/planning/dividas-tecnicas.md` | exit 0 · **`Linting: 1 file`** · 0 issues | `3caf102` |
| Classificador — content | `printf 'src/content/glossario/pt-br/acumulacao.md'` → `node scripts/ci/classify-scope.mjs` | `content` | `3caf102` |
| Classificador — 30 `.md` de conteúdo | `git ls-tree -r --name-only 3caf102` filtrado por `^src/content/.*\.md$` (30) → `node scripts/ci/classify-scope.mjs` | `content` | `3caf102` |
| Classificador — config e DT | `.markdownlint-cli2.jsonc` e `docs/planning/dividas-tecnicas.md` → `node scripts/ci/classify-scope.mjs` | `code` / `code` | `3caf102` |
| Faixa content-only — classificador | `git rev-parse <ref>:scripts/ci/classify-scope.mjs` em `d7a5ea9`, `5b5ee0bf`, `aa46196`, `3caf102` | blob `aaae164e760166b49fe63afab395e739668f2d098f507cb77d23aca77f24c550` nos 4 — idêntico | `3caf102` |
| Faixa content-only — `if:` do `quality` | `git show 3caf102:.github/workflows/ci.yml` · blob em `aa46196` × `3caf102` | `ci.yml:293` `if: needs.scope.outputs.full == 'true'`; blob `2e8d03e0…` idêntico a `aa46196` | `3caf102` |
| Faixa content-only — hook e script | `git diff aa46196..3caf102 --stat -- .husky/pre-commit package.json scripts/ci/classify-scope.mjs .github/workflows/ci.yml` | vazio | `3caf102` |
| `.markdownlint-cli2.jsonc` — só ignores/comentário | `git diff aa46196..3caf102 -- .markdownlint-cli2.jsonc` | +11/−1: `"src/content/**"` em `ignores` + 9 linhas `//`; `config`/`globs` sem diff | `3caf102` |
| Whitespace | `git diff aa46196..3caf102 --check` | exit 0 · sem achados | `3caf102` |
| Base móvel — merge com `67cf310` | `git merge-tree --write-tree 67cf310 3caf102` · `lint:md` na árvore `60ef5a5…` | árvore limpa · **40 files · 0 issues** | `67cf310` × `3caf102` |
| Lint (ESLint) | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `3caf102` |
| Check | `npx astro check` · astro 7.4.14 + @astrojs/check 0.9.12 + TS 6.0.3 | exit 0 · **184 arquivos: 0 errors / 0 warnings / 0 hints** | `3caf102` |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos · 362 passed · 2 skipped (364)** | `3caf102` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `3caf102` |
| Semgrep | `semgrep scan --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit aa46196 .` · **1.190.0** | exit 0 · **50 regras em 2 arquivos (diff-aware) · 0 findings** | `3caf102` (base `aa46196`) |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 --format json --output … .` · **0.77.0** (em `git archive 3caf102`, sem `node_modules`) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `3caf102` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=aa46196..3caf102` · **8.30.1** | exit 0 · **1 commit · ~2,24 KB · no leaks found** | `3caf102` |
| Gitleaks (cumulativo da stack) | `gitleaks detect … --log-opts=d7a5ea9..3caf102` · 8.30.1 | exit 0 · **3 commits · ~16,15 KB · no leaks found** | `3caf102` |
| CI (`gh pr checks 137`) | — | **`no checks reported`** — base `ci/lint-md-scope-pin-t_068f0dd6` ≠ `main`; workflows disparam só em PR para `main` | `3caf102` |
| A11y/E2E | `npm run test:e2e` | N/A local — diff não toca UI/rota (config de lint + DT); CI do `#128`/`#130` cobre a árvore | `3caf102` |
| Lighthouse | Lighthouse CI (mobile) | N/A local — diff não toca página; CI do `#128` PASS | `3caf102` |
| `lint:md` do próprio parecer | `npx -y markdownlint-cli2@0.24.2 --no-globs docs/reviews/markdownlint-site-review.md docs/reviews/README.md` (config do head `3caf102` como untracked) | exit 0 · **`Linting: 2 files`** · 0 issues | commit do parecer |
| Gate parser (dry-run) | `node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 137 --base aa46196 --head 3caf102 --author opedropontes --mode report --target HEAD` (no commit do parecer) | `✅ Parecer APROVADO localizado — docs/reviews/markdownlint-site-review.md (head 3caf1027230 = head do PR)` | commit do parecer |

> **Nota do Trivy (transparência):** como nas rodadas anteriores, o Trivy rodou em `git archive 3caf102` limpo (sem `node_modules`), igual ao CI: exit 0, 1 target, 0 findings.

### Rodada 3 — checks (head `aa46196`, histórico)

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

### Rodada 5 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 2 novas `[SUGESTÃO]` (S14–S15) · S10 fechado

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S10 | `[SUGESTÃO]` — **fechado** | `scripts/lint-md-file.mjs` · `package.json:18` | Antes: `lint:md:file` sem args ou com caminho inexistente ⇒ `Linting: 0 files` · exit 0 (verde falso). Depois: guard fail-closed — sem arquivo posicional ou com caminho inexistente ⇒ **exit 2** antes do CLI; caso contrário delega ao pin `markdownlint-cli2@0.24.2 --no-globs` e propaga o exit code; `npx` invocado sem shell | probes: sem args · `nao-existe.md` · só `--fix` · mistura ⇒ exit 2; feliz ⇒ `Linting: 2 files` · 0 issues · exit 0; `probe-bad.md` (MD022) ⇒ exit 1; `tests/unit/lint-md-file.test.ts` 4/4 | fechado em `67cf310` |
| S14 | `[SUGESTÃO]` | `scripts/lint-md-file.mjs:44-54` | O guard valida **existência** do caminho, não "lintou ≥1 arquivo": alvo existente porém **ignorado** (`AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`; pós-`#137`, `src/content/**`) ⇒ `Linting: 0 files` · exit 0 (o verde falso persiste); arquivo não-`.md` existente (`package.json`) ⇒ `Linting: 1 file` · 0 issues · exit 0; diretório (`scripts`) ⇒ linta `.mjs`/`.sh` como Markdown (10 files · 196 issues · exit 1). Corrige a observação da rodada 4 ("o guard passa a falhar em `0 files`") | `node scripts/lint-md-file.mjs AGENTS.md` ⇒ exit 0 · `Linting: 0 files`; `… docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` ⇒ idem; `… package.json` ⇒ exit 0 · `Linting: 1 file`; `… scripts` ⇒ exit 1 · 196 issues | card `t_ca8ca853` |
| S15 | `[SUGESTÃO]` | PR `#130` (corpo) | Corpo do PR ficou no head `aa46196`: `Head: aa46196…` na evidência de checks; linha `package.json` afirma `scripts["lint:md:file"] = "npx -y markdownlint-cli2@0.24.2 --no-globs"` (agora falso); texto não menciona o guard fail-closed/S10; `Accuracy Score: 96` medido no head anterior. A prova do head `67cf310` está só no comentário do PR (`#issuecomment-8082465824`) | `gh pr view 130 --json body`: `test("fail-closed")` = false; `test("aa46196")` = true; `grep` por `lint-md-file` = 0 | card `t_acc87a89` |

**Pendências carregadas (não fechadas neste range):** S3 (`t_7fe2070e` — fix no PR `#132`, head `2192da5`); S6 e S7 (`t_fd6428d6` — fix no PR `#136`, head `aeee466`); S9 (`t_0617e5b9`); S12 (`t_09c35d46`); S13 (`t_81e68624`). **Fechado nesta rodada:** S10 (commit `67cf310`). **Fechados anteriormente:** S1, S4 (`aa46196`), S8 (`3caf102`), S11 (corpo do PR `#130`), S2, S5, A6, A7 e o gate da DT-001.

#### Observações (rodada 5 — não são achados)

- **`lint:md:file` não está no CI nem no husky** (ambos usam `npm run lint:md`, árvore inteira: `ci.yml:372`, `.husky/pre-commit:27`): a correção fecha o falso verde do critério da spec §8 para uso local/docs; nenhum pipeline muda.
- **`npx` sem shell:** `resolveNpx()` usa `join(dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npx-cli.js')` (existe neste host) e cai no `npx` do PATH só no POSIX (`process.platform !== 'win32'`). No Windows sem `npx-cli.js` ao lado do `node`, o script sai 2 com mensagem clara (fail-closed) — não é o caso do Node oficial.
- **`--` é descartado** em `parseTargets` (o npm entrega os args sem `--`; se vier, é filtrado); flags vão antes dos arquivos em `cliArgv` (`--no-globs … flags … files`).
- **`spawnSync` sem `cwd`** herda o diretório atual — o `.markdownlint-cli2.jsonc` é resolvido do cwd, como no CLI direto.
- **`--fix` como flag** continua indo para o CLI (por desenho): `lint:md:file -- --fix docs/foo.md` funciona; `--fix` sozinho (sem arquivo) ⇒ exit 2.
- **A spec §8 (`:449`) promete só o que foi medido** ("exige ≥1 arquivo existente"): o texto corresponde ao código; o residual de `0 files` em alvo ignorado é a S14.
- **`docs/planning/dividas-tecnicas.md` (linhas S1/S4)** não mudou no `67cf310`; o texto do S1 ("script injeta `--no-globs`") segue correto (via guard).
- **`git archive` descartável** em scratch com probes sintéticos (`probe-bad.md`, `probe-good.md`) — nenhum probe entrou no repo; worktree limpo (`git status --short` vazio após os testes).
- **O parecer da rodada 4 (`#141`, `pr: "#137"`, head `3caf102`)** foi preservado verbatim abaixo; a rodada 5 sobrescreve o frontmatter para `pr: "#130"` / `head: 67cf310` (um `pr` por vez no gate) — a ordem de merge está no topo deste documento.

> **Rodada 4 (histórico) — head `3caf102` (PR `#137`):** conteúdo da rodada 4 preservado verbatim abaixo (veredito `APROVADO`, 2 novas `[SUGESTÃO]` — S12/S13; S8 e S11 fechados; parecer original no PR docs-only `#141`).

### Rodada 4 — 2026-12-25 — `APROVADO` · 0 `[BLOQUEANTE]` · 0 `[ALTO]` · 0 `[MÉDIO]` · 2 novas `[SUGESTÃO]` (S12–S13) · S8 fechado

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência | Card |
| :--- | :--- | :--- | :--- | :--- | :--- |
| S8 | `[SUGESTÃO]` — **fechado** | `.markdownlint-cli2.jsonc:67-76` · `docs/planning/dividas-tecnicas.md:24` | Antes: o glob `**/*.md` incluía os 30 `.md` de `src/content/glossario/pt-br/` (classificados `content`); o `quality` (só `if: full`) os lintava num PR de código e o gate parecia cobrir conteúdo nunca lintado em content-only. Depois: `src/content/**` em `ignores` — conteúdo editorial do CMS fora da política de Markdown, com o motivo em comentário e o gatilho de revisão na DT-001 | `lint:md` = 40 files · 0 issues (era 70); `.md` com defeito em `src/content/` ignorado (40 files), em `docs/` lintado (41 files · exit 1); classificador segue `content`; `classify-scope.mjs` e `if:` do `quality` byte-idênticos | fechado em `3caf102` |
| S11 | `[SUGESTÃO]` — **fechado** | PR `#130` (corpo) | Antes: corpo sem Accuracy Score e com `Semgrep — N/A — não instrumentado (t_XXXXXXXX)` e "(CI cobre)" num head com 0 checks. Depois: `Accuracy Score: 96` + tabela corrigida (nota explícita de que o CI só roda após o retarget) | `gh pr view 130 --json body`: `grep -ic accuracy` = 2; `t_XXXXXXXX` = 0; "CI cobre" = 0 | fechado em `t_93a26fef` (corpo do PR `#130`) |
| S12 | `[SUGESTÃO]` | PR `#137` (corpo) · handoff `t_27f2d33e` | Corpo do PR **sem `Accuracy Score 0–100`** e tabela de checks com 7 linhas "N/A — não instrumentado neste run … CI cobre" / "N/A — roda no CI" para testes, lint, check, build, Semgrep, Trivy e Gitleaks — mas `gh pr checks 137` → **`no checks reported`** (base ≠ `main`). Reincidência do S11 (PR `#130`) e do S9 (PR `#128`); a causa-raiz do score (template sem o campo) está em `t_1bead44b` / PR `#139` | `gh pr view 137 --json body`: `grep -ic accuracy` = 0; "CI cobre" = 1; `gh pr checks 137` = `no checks reported` | card `t_09c35d46` |
| S13 | `[SUGESTÃO]` | `CHANGELOG.md:38` | A entrada `[Unreleased] › Added` (do `#116`) enumera os `ignores` do `site` como `node_modules`, `dist`, `.astro`, `test-results`, `playwright-report`, `coverage`, `AGENTS.md` — sem `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` (desde o `#128`) e agora sem `src/content/**`. Mudança `ci` ⇒ entrada é opcional (CONTRIBUTING §3), mas o texto de `[Unreleased]` fica incompleto | `CHANGELOG.md:38`; diff do range não toca o CHANGELOG; o PR `#136` reescreve a mesma linha (S7) e também não acrescenta os dois ignores | card `t_81e68624` |

**Pendências carregadas (não fechadas neste range):** S3 (`t_7fe2070e` — correção no PR `#132`, head `2192da5`); S6 e S7 (`t_fd6428d6` — correção no PR `#136`, head `aeee466`); S9 (`t_0617e5b9` — comentário com o score no PR `#128`; o corpo do `#128` segue sem o campo); S10 (`t_2e683727` — correção já empurrada em `67cf310`, novo head do PR `#130`, fora deste range; card de parecer `t_2c09e508`). **Fechados nesta rodada:** S8 (commit `3caf102`) e S11 (corpo do PR `#130`). **Fechados anteriormente:** S1, S4 (`aa46196`), S2, S5, A6, A7 e o gate da DT-001.

#### Observações (rodada 4 — não são achados)

- **O `#137` não tem CI no GitHub** (`no checks reported`) por ser empilhado (base ≠ `main`); o CI roda no retarget para `main`. Registrado no estado do PR e coberto por execução local do revisor.
- **Base móvel:** `ci/lint-md-scope-pin-t_068f0dd6` andou para `67cf310` (S10) durante a revisão; o range congelado é o do PR (`aa46196..3caf102`); `merge-tree` limpo e `lint:md` na árvore mesclada = 40 files · 0 issues.
- **`--no-globs` em caminho de conteúdo** agora devolve `Linting: 0 files` · exit 0 (o `ignores` vale também para `lint:md:file`): é o fail-open residual já coberto pelo S10 (card `t_2e683727`, correção em `67cf310` — o guard `scripts/lint-md-file.mjs` passa a falhar em `0 files`).
- **A spec §8 (`:449`) não mudou** — o critério fala em "docs tocadas"; o conteúdo (`src/content/**`) não é "doc" e não é lintado por desenho (faixa content-only valida por Astro Check + build, §2.4/§3.3). Sem contradição.
- **`docs/specs/pipeline-conteudo.md` §8 "Sem regex duplicada"** (`grep -R "src/content/" .github scripts | grep -v scripts/ci/classify-scope.mjs` vazio) não é afetado: o `src/content/**` novo está no `.markdownlint-cli2.jsonc`, fora de `.github/` e `scripts/`.
- **O comentário do config cita "S8 do parecer `markdownlint-site-review.md` (rodada 2)"** — correto: o S8 nasceu na rodada 2.
- **`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` segue em `ignores`** (linha 66) e agora tem companhia de `src/content/**` (linha 76); a vírgula final da linha 66 virou separador — nenhuma outra linha de `ignores` mudou.

> **Rodada 3 (histórico) — head `aa46196` (PR `#130`):** conteúdo da rodada 3 preservado verbatim abaixo (veredito `APROVADO`, 2 novas `[SUGESTÃO]` — S10/S11; S1 e S4 fechados; parecer original no PR docs-only `#135`).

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
| S8 `[SUGESTÃO]` (rodada 2) — `lint:md` não roda em PR content-only; 30 `.md` de `src/content/glossario` no glob | `3caf1027230a2d738093209bc489542099cd7023bc3b7ba30a570ebb1404a695` | `npm run lint:md` → `Linting: 40 files` · 0 issues (era 70); `src/content/**` em `ignores` (`.markdownlint-cli2.jsonc:76`); classificador segue `content` nos 30 `.md`; controle negativo: defeito em `src/content/` ignorado (40 files), em `docs/` lintado (41 files · exit 1) |
| S11 `[SUGESTÃO]` (rodada 3) — PR `#130` sem Accuracy Score + evidência de checks incorreta | sem commit (edição do corpo do PR `#130`, card `t_93a26fef`) | `gh pr view 130 --json body`: `Accuracy Score: 96` (`grep -ic accuracy` = 2); `t_XXXXXXXX` = 0; "CI cobre" = 0 |
| S10 `[SUGESTÃO]` (rodada 3) — `lint:md:file` fail-open: sem args ou path inexistente → `Linting: 0 files`, exit 0 | `67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b` | `scripts/lint-md-file.mjs`: sem args · `nao-existe.md` · só `--fix` · mistura ⇒ **exit 2**; `lint:md:file -- CHANGELOG.md docs/planning/dividas-tecnicas.md` ⇒ `Linting: 2 files` · 0 issues · exit 0; `probe-bad.md` (MD022) ⇒ exit 1; `tests/unit/lint-md-file.test.ts` 4/4 |

> Rodada 4 fechou **S8** (commit `3caf102`) e **S11** (corpo do PR `#130`); a rodada 5 fecha **S10** (commit `67cf310`). Pendências abertas: S3, S6, S7, S9, S12, S13, S14 e S15 — todas `[SUGESTÃO]` com card. O parecer segue `APROVADO`.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S3 | `[SUGESTÃO]` | (rodada 1) DT-001 fora da convenção do PO (módulo, status `aberta`/`em_pagamento`/`quitada`, gatilho objetivo) — fix no PR `#132` (head `2192da5`), empilhado no `#130` | `t_7fe2070e` | `@documentador` |
| S6 | `[SUGESTÃO]` | DT-001 cita o `#120` (será superseded) como PR do gate — apontar `#128` (fix no PR `#136`, head `aeee466`) | `t_fd6428d6` | `@documentador` |
| S7 | `[SUGESTÃO]` | `CHANGELOG.md` `Added` (`:38`, do `#116`) fala do gate/passivo como pendentes; harmonizar com a `Changed` (fix no PR `#136`, head `aeee466`) | `t_fd6428d6` | `@documentador` |
| S9 | `[SUGESTÃO]` | PR `#128` sem `Accuracy Score 0–100` no corpo (reincidência do S2; contrato de handoff) — comentário com o score retroativo feito no card; o corpo segue sem o campo | `t_0617e5b9` | `@infra` |
| S12 | `[SUGESTÃO]` | PR `#137` (corpo) sem `Accuracy Score 0–100` + evidência de checks "CI cobre"/"roda no CI" num head com `no checks reported` (reincidência S9/S11; raiz em `t_1bead44b`/PR `#139`) | `t_09c35d46` | `@infra` |
| S13 | `[SUGESTÃO]` | `CHANGELOG.md:38` (`Added`) enumera os `ignores` do `site` sem `src/content/**` nem `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` | `t_81e68624` | `@documentador` |
| S14 | `[SUGESTÃO]` | guard fail-closed só valida existência: alvo existente ignorado (`AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`; pós-`#137`, `src/content/**`) sai `Linting: 0 files` exit 0; não-`.md` existente (`package.json`) sai `Linting: 1 file` 0 issues exit 0; diretório (`scripts`) linta `.mjs`/`.sh` como Markdown | `t_ca8ca853` | `@infra` |
| S15 | `[SUGESTÃO]` | corpo do PR `#130` no head `aa46196`: `Head: aa46196…` na evidência de checks, `lint:md:file` descrito como `npx -y … --no-globs` (falso) e sem menção ao guard/S10 | `t_acc87a89` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff da rodada 5 é um guard de lint (`scripts/lint-md-file.mjs`), 4 testes herméticos, aviso no config/spec e entrada de CHANGELOG. |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou beacon novo; o guard imprime no erro apenas o caminho informado na linha de comando (`argv` do próprio usuário) e delega ao CLI de lint, que só lê arquivos `.md` do repo; portal segue sem cookie/analytics de terceiros (inalterado). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `N/A` | Nenhum armazenamento novo; os `git archive`/probes do revisor ficam em scratch descartável, fora do repo. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Nenhum dado real no diff; probes sintéticos (`probe-bad.md`, `probe-good.md`) em `git archive` descartável; testes herméticos (sem rede, sem fixture com dado pessoal); nenhum arquivo de `src/content/**` foi alterado. |

## STRIDE

`N/A — risco baixo (triagem sem SIM)`: o PR marca **Não** nas cinco perguntas da triagem (auth,
PII/menor, contrato cross-repo, dinheiro, migração destrutiva) ⇒ `risco_provisorio: baixo` /
`risco_efetivo: baixo`. Superfície da rodada 5: um script Node que valida existência de caminho e
delega ao CLI pinado via `spawnSync` com array de argumentos (sem shell; o `npx-cli.js` é resolvido
do próprio Node no Windows), 4 testes herméticos, aviso no config de lint, uma linha da spec e uma
entrada de CHANGELOG. Nenhum runtime de produto, permissão, segredo, dependência
(`package-lock.json` intacto) ou contrato cross-repo alterado; o gate (`quality`/husky, que chama
`lint:md`) e a faixa content-only não mudam (classificador e `if:` byte-idênticos).

## Referências

- Spec `docs/specs/pipeline-conteudo.md` (§2.4/§3.3 — faixa content-only; §8, linha 449) · pareceres de origem `docs/reviews/pipeline-conteudo-review.md` (A6/A7) e `docs/reviews/markdownlint-site-review.md` (rodadas 1–4)
- `docs/planning/dividas-tecnicas.md` (DT-001, bullets S1/S4 nas linhas 22-23) · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#130` (head `67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b`; range `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519..67cf310c590ad45c953d037693154565df9400828a759e92e6517a61bfcf9f2b`; base `5b5ee0bf` = `#128`) · PR `#128` (consolida `#116` = `bcad9a0b`, `#120` = `691d46f8`)
- PR `estudemarxismo/site#137` (head `3caf102`, S8; base `ci/lint-md-scope-pin-t_068f0dd6`) · PR `estudemarxismo/site#130` (head `67cf310`, S10)
- PRs docs-only: `#133` (parecer rodada 2, head `c896499`) · `#135` (parecer rodada 3, head `983bc44`) · `#141` (parecer rodada 4, head `619de2e8`) · `#132` (DT-001 na convenção do PO, head `2192da5`) · `#136` (S6/S7, head `aeee466`) · `#138` (CHANGELOG do #129, head `1cb31c1`) · `#139` (PR template com Accuracy Score, head `a960d4c`) · `#126`/`#118`/`#115` superseded
- Issue `estudemarxismo/site#107` · cards `t_2c09e508`, `t_2e683727`, `t_1d9d6bdd`, `t_a120464a`, `t_b559ed97`, `t_068f0dd6`, `t_7fe2070e`, `t_93a26fef`, `t_fd6428d6`, `t_0617e5b9`, `t_8a08040f`, `t_1bead44b`, `t_09c35d46`, `t_81e68624`, `t_ca8ca853` (S14), `t_acc87a89` (S15)
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc` e `estudemarxismo-cms/package.json`
