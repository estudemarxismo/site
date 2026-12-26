---
feature: markdownlint-site
issue: "#107"
pr: "#128"
range: d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519
head: 5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519
reviewed_at: 2026-12-25T22:05:00-03:00
verdict: APROVADO
rounds: 2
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
---

# Review `@sec` — `markdownlint-site` (site) — PR #128 — rodada 2 (consolidado #116/#120)

- **Card de origem:** `t_b559ed97` (rodada 2 do parecer `markdownlint-site` sobre o PR consolidado) · **Issue:** `#107` · **PR:** `estudemarxismo/site#128` (`main` ← `ci/markdownlint-site-consolidado`)
- **Spec:** `docs/specs/pipeline-conteudo.md` (§8 — critério `Lint de Markdown`, linha 449) · **DT:** `docs/planning/dividas-tecnicas.md` (DT-001, DT-002)
- **Head congelado:** `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` (`ci(lint): markdownlint no site — política + script lint:md + gate no ci.yml/husky (consolida #116/#120; refs #107)`)
- **Base congelada / merge-base:** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad` (`= origin/main`)
- **Range congelado:** `d7a5ea923e99bddae2e1cb763356f8e39ada6b846381e0f8c08df937e44a2bad..5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519` — **1 commit**, **8 arquivos**, +107/−3
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 2 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, 7 `[SUGESTÃO]` abertas (S1, S3, S4 da rodada 1 + S6–S9 desta rodada; S2 e S5 fechados). Nada bloqueia o merge.
- **Estado do PR no veredito (25/12/2026 22:05 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=5b5ee0bf`; CI **14 checks: 11 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke pós-merge`) · **1 FAILURE** (`GATE 2 — parecer @sec` — esperado: é este parecer que o fecha depois de entrar na `main`).
- **PRs irmãos no momento do veredito:** `#130` (S1/S4, head `aa46196`, **empilhado neste branch** — base `ci/markdownlint-site-consolidado`) · `#126` (consolidação dos pareceres rodada 1 `gate2-base-ref` + `markdownlint-site`, head `79065bd`) · `#116`/`#120`/`#118`/`#115` abertos/superseded. Se o `#130` entrar no branch antes deste PR, o head se move (`5b5ee0b` → `aa46196`) e **este parecer não cobre o novo head** — nova rodada.
- **Este parecer (PR docs-only) supera o `#126`, o `#118` e o `#115`:** traz o `gate2-base-ref-review.md` com blob idêntico ao `#126`/`#115`, o `markdownlint-site-review.md` em rodada 2 e as duas linhas no índice `docs/reviews/README.md`.

## Resumo executivo (rodada 2)

O PR `#128` **consolida num único commit (`5b5ee0b`, base `d7a5ea9`) os PRs `#116` e `#120`** — que ficaram `DIRTY`/superseded pelo conflito de `CHANGELOG.md` — e entrega o que a rodada 1 aprovou (`#116`: política + `npm run lint:md`, A6/A7) **mais** o que ainda não tinha parecer (`#120`: gate no `ci.yml` + `.husky/pre-commit`, `ignores` do relatório histórico, fence `text` do `README.md`). Verifiquei o diff consolidado arquivo a arquivo contra a `main` (`d7a5ea9`) e contra os dois heads de origem (`bcad9a0`, `691d46f`):

- **Estado do head = união fiel de `#116` + `#120`.** `git diff --name-status d7a5ea9 5b5ee0b` = **8 arquivos**; `.markdownlint-cli2.jsonc`, `package.json`, `.husky/pre-commit`, `README.md` e `docs/planning/dividas-tecnicas.md` são **byte-idênticos ao head do `#120`** (`git diff 691d46f 5b5ee0b` nesses arquivos = vazio); `.github/workflows/ci.yml` = `main` + as **7 linhas exatas** do `#120`; `docs/specs/pipeline-conteudo.md` = `main` + **1 linha** (A7, linha 449) com a **errata do `#121` intacta**; `CHANGELOG.md` = `main` + **4 linhas** (2 `Added` de `#116` + 2 `Changed` de `#120`) — o conjunto de linhas adicionadas é **idêntico** à união das origens (comparação por conjunto, byte a byte). `.markdownlint-cli2.jsonc` vs head do `#116`: só o ignore novo de `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` (com a justificativa de histórico).
- **O gate entrou onde a DT-001 mandou e a faixa content-only não foi tocada.** Novo passo `Lint de Markdown (markdownlint-cli2)` → `npm run lint:md` no job `quality` (`ci.yml:371-372`), que mantém `if: needs.scope.outputs.full == 'true'` (`ci.yml:293`), + `.husky/pre-commit:27` (`npm run lint && npm run lint:md && npx astro check && npm test`). O job `content` (fast-path) e o classificador `scripts/ci/classify-scope.mjs` **não mudam**; o CI deste PR classificou `full=true content_only=false (PR com código — suíte integral)` e **executou** o passo (`Linting: 70 files` · `Summary: 0 issues in 0 files` — log do job `160366213923`, run `51870453077`). **Nenhuma dependência nova**: `package.json` +1 script (`lint:md`), `package-lock.json` intacto.
- **O passivo da DT-001 está zerado na árvore:** `npm run lint:md` no head `5b5ee0b` → **exit 0 · 70 arquivos · 0 issues** (na rodada 1, `bcad9a0`, era 296 issues em 19 arquivos; o `#119`, já na `main`, zerou).
- **Checks determinísticos todos PASS no head** (tabela §Checks): `lint:md` 0 issues · eslint 0 · astro check 184/0/0/0 · vitest 47 arquivos/362 passed/2 skipped · `npm audit` 0 · Semgrep 0 findings (92 regras/8 arquivos, diff-aware) · Trivy 0 CRITICAL/HIGH (1 target `package-lock.json`) · Gitleaks 1 commit/0 leaks. CI: 11 PASS + 2 skipping + `GATE 2` FAIL por design.
- **Sem `[BLOQUEANTE]`/`[ALTO]`/`[MÉDIO]`.** As 4 `[SUGESTÃO]` novas (S6–S9) são de precisão de doc/handoff e de **cobertura** — todas com card. As pendências S1, S3 e S4 da rodada 1 seguem com card (S1/S4 com o PR `#130` empilhado); S2 e S5 fechados.

**Por que `APROVADO`:** zero achado bloqueante/alto/médio; nenhum segredo; nenhuma mudança de runtime, permissão ou contrato; o gate novo está no lugar que a DT-001 desenhou sem alterar a faixa content-only; todos os checks determinísticos verdes no head.

## Escopo do diff consolidado (1 commit, 8 arquivos, +107/−3)

| Arquivo | Δ | O que muda | Origem |
| :--- | :--- | :--- | :--- |
| `.markdownlint-cli2.jsonc` | +59 (novo) | política do `site`: `config` espelho do `cms` (MD013/MD033/MD060/MD029/MD028/MD041/MD038 off, MD024 `siblings_only`, MD004 `consistent`), `globs` `**/*.md`, `ignores` do site + `.astro/**` + `AGENTS.md` + `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` (histórico, justificado) | `#120` (= `#116` + 1 ignore) |
| `package.json` | +1 | script `"lint:md": "npx -y markdownlint-cli2@0.24.2"` (sem dependência, sem lockfile) | `#116` = `#120` |
| `.github/workflows/ci.yml` | +7 | passo `Lint de Markdown (markdownlint-cli2)` → `npm run lint:md` no job `quality` (`if: full == 'true'` inalterado) | `#120` |
| `.husky/pre-commit` | +4/−1 | cadeia vira `npm run lint && npm run lint:md && npx astro check && npm test` | `#120` |
| `README.md` | +1/−1 | fence ```` ``` ```` → `text` (MD040 do bloco `Estrutura`) | `#120` |
| `docs/planning/dividas-tecnicas.md` | +30 (novo) | DT-001 (agora **Resolvida**: passivo `#119` + gate `#120`) e DT-002 (`verify-spec-evidence.mjs` — resolvida) | `#120` sobre `#116` |
| `docs/specs/pipeline-conteudo.md` | +1/−1 | §8 linha 449: critério `Lint de Markdown` (sem `verify-spec-evidence.mjs`) — A7 | `#116`/`#120` |
| `CHANGELOG.md` | +4 | `[Unreleased]`: `Added` ×2 (`#116`) + `Changed` ×2 (`#120`), união das origens | `#116` + `#120` |

**Escopo cirúrgico:** 8 arquivos = união exata de `#116` + `#120` (nada além); nada removido além do
fence do `README.md`; nenhum arquivo de código de produto (`src/**`, `public/**`); allowlist
`docs/release-paths.txt` intacta — `.markdownlint-cli2.jsonc`, `.github/**`, `.husky/**` e `package.json`
estão **fora** dela, então este PR é "com código" e exige este parecer (coerente com o CI:
`full=true`). **Issue** `#107` referenciada no commit (`refs #107`) e no corpo do PR (`Refs #107`).

## Contrato × card (rodada 2)

| Origem | O que pedia | Verificado no head `5b5ee0b` | Situação |
| :--- | :--- | :--- | :--- |
| **A6** `[SUGESTÃO]` (parecer `pipeline-conteudo`, rodada 1) | política de markdownlint reproduzível no `site` | `.markdownlint-cli2.jsonc` (config idêntico ao `cms`, globs `**/*.md`, ignores do `site`) + `npm run lint:md`; árvore = **70 files · 0 issues** | **OK** |
| **A7** `[SUGESTÃO]` (parecer `pipeline-conteudo`, rodada 1) | tirar da spec §8 a citação a `verify-spec-evidence.mjs` | `docs/specs/pipeline-conteudo.md:449` sem o critério; só a nota A7/DT-002; `git ls-files` sem `verify-spec` em `site` e `cms` | **OK** |
| **DT-001** | limpar o passivo + instrumentar o gate no `ci.yml`/husky | passivo zerado no `#119`; gate em `ci.yml:371-372` (job `quality`) e `.husky/pre-commit:27`; o CI provou o passo no run `51870453077` | **OK** — ressalva S6 (cita `#120`) |
| **DT-002** | registrar a resolução de A7 | `docs/planning/dividas-tecnicas.md:10,23-25` | **OK** |
| **CHANGELOG** | união das entradas de `#116`/`#120` em `[Unreleased]` | `CHANGELOG.md:38` (`Added`) e `:45-46` (`Changed`): 4 linhas distintas, texto byte-idêntico às origens; +4/−0 vs `main` | **OK** — ressalva S7 (redação da `Added`) |
| **Spec** | não alterar o contrato aprovado além do necessário (errata `#121` intacta) | diff da spec = **1 linha** (449); R18/§7.2 da errata `#121` intactos | **OK** |
| **Faixa content-only** | o gate novo não pode quebrar a faixa e deve rodar conforme a DT-001 | `quality` segue `if: full == 'true'` (`ci.yml:293`); `content` e `classify-scope.mjs` inalterados; CI do PR: `full=true content_only=false`; o passo roda no `quality` + husky como a DT-001 manda | **OK** — observar S8 (cobertura) |
| **Escopo cirúrgico** | só o que o card pede | 8 arquivos = união de `#116` + `#120`; nenhum arquivo extra; nada removido além do fence do `README.md` | **OK** |

## Faixa content-only — o que o gate novo (não) toca

- **Não quebra a faixa.** O job `quality` continua com `if: needs.scope.outputs.full == 'true'`
  (`ci.yml:293`) e o job `content` (fast-path content-only) não foi tocado; o classificador
  `scripts/ci/classify-scope.mjs` não foi tocado. PR content-only segue com Astro check + build
  (spec §2.4/§3.3: content-only não roda lint/audit/unit/E2E/Lighthouse).
- **O gate roda conforme o desenho da DT-001:** passo no job `quality` (`ci.yml:371-372`) + cadeia do
  `.husky/pre-commit:27`. O CI deste PR (que é "com código" — toca `.github/**`, `.husky/**`,
  `package.json`, config) classificou `full=true content_only=false` (log do job `Escopo do gate`
  `160366142848`) e **executou** o passo: `Linting: 70 files` · `Summary: 0 issues in 0 files`.
- **Lacuna de cobertura (S8, `[SUGESTÃO]`):** como o gate vive só no `quality`, PR content-only não
  passa pelo `lint:md`; e 30 `.md` de `src/content/glossario/pt-br/` estão no glob `**/*.md` (não
  ignorados) e são classificados como `content`. Registrado com card `t_27f2d33e` para o `@infra`
  decidir (rodar no job `content`, ignorar `src/content/**` ou aceitar e registrar).

## Checks determinísticos (rodada 2 — head `5b5ee0b`)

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

> O gate que a rodada 1 aceitou deferir na DT-001 (`t_beb0b5bf`) **foi instrumentado** neste range
> (`5b5ee0b`) e provado no CI; o parecer segue `APROVADO` com as 7 `[SUGESTÃO]` abertas na §Pendências.

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | (rodada 1) `npm run lint:md <arquivo>` não isola (globs do config) — precisa `--no-globs`; PR `#130` empilhado neste (`lint:md:file`) | `t_068f0dd6` | `@infra` |
| S4 | `[SUGESTÃO]` | (rodada 1) `npx -y` baixa/executa o CLI do npm num check obrigatório/hook; decisão de manter (paridade `cms`) + gatilho registrada no PR `#130`/DT-001 | `t_068f0dd6` | `@infra` |
| S3 | `[SUGESTÃO]` | (rodada 1) DT-001 fora da convenção do PO (módulo, status `aberta`/`em_pagamento`/`quitada`, gatilho objetivo) | `t_7fe2070e` | `@documentador` |
| S6 | `[SUGESTÃO]` | DT-001 cita o `#120` (será superseded) como PR do gate — apontar `#128` | `t_fd6428d6` | `@documentador` |
| S7 | `[SUGESTÃO]` | `CHANGELOG.md` `Added` (`:38`, do `#116`) fala do gate/passivo como pendentes; harmonizar com a `Changed` | `t_fd6428d6` | `@documentador` |
| S8 | `[SUGESTÃO]` | `lint:md` não roda em PR content-only (`quality` é `if: full`); 30 `.md` de `src/content/glossario` no glob — decidir (rodar no `content`, ignorar `src/content/**` ou aceitar) | `t_27f2d33e` | `@infra` |
| S9 | `[SUGESTÃO]` | PR `#128` sem `Accuracy Score 0–100` (reincidência do S2; contrato de handoff) | `t_0617e5b9` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é config de lint, 1 script, 1 passo de CI, 1 hook e docs. |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou beacon novo; o CLI de lint só lê arquivos `.md` do repo; o passo do CI imprime só contagem de arquivos/issues (`70 files`, `0 issues`); portal segue sem cookie/analytics de terceiros (inalterado). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `N/A` | Nenhum armazenamento novo (nenhum artefato ou cache publicado). |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Nenhum dado real no diff; experimentos do revisor só com o conteúdo do próprio repo (worktrees descartáveis em scratch); nenhuma fixture com dado pessoal. |

## STRIDE

`N/A — risco baixo (triagem sem SIM)`: o PR marca **Não** nas cinco perguntas da triagem (auth,
PII/menor, contrato cross-repo, dinheiro, migração destrutiva) ⇒ `risco_provisorio: baixo` /
`risco_efetivo: baixo`. Superfície: config de lint + script local + 1 passo no job `quality` do
`ci.yml` (permissões do job inalteradas: `contents: read`/`packages: read`) + hook local + docs.
Nenhum runtime, permissão, segredo ou contrato alterado; a faixa content-only não muda.

## Referências

- Spec `docs/specs/pipeline-conteudo.md` (§8, linha 449) · parecer de origem `docs/reviews/pipeline-conteudo-review.md` (A6/A7)
- `docs/planning/dividas-tecnicas.md` (DT-001, DT-002) · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#128` (head `5b5ee0bf57859e5612b9453a9391e78a9220a6697055550f1ba61019f819f519`; consolida `#116` = `bcad9a0b`, `#120` = `691d46f8`)
- PRs relacionados: `#130` (S1/S4, empilhado) · `#126`/`#118`/`#115` (pareceres da rodada 1, superseded por este PR docs-only)
- Issue `estudemarxismo/site#107` · cards `t_b559ed97`, `t_53fe9072`, `t_beb0b5bf`, `t_068f0dd6`, `t_7fe2070e`, `t_8a08040f`, `t_fd6428d6`, `t_27f2d33e`, `t_0617e5b9`
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc` e `estudemarxismo-cms/package.json`
