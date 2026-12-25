---
feature: markdownlint-site
issue: "#107"
pr: "#116"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
head: bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
reviewed_at: 2026-12-25T20:31:00-03:00
verdict: APROVADO
rounds: 1
risco_efetivo: baixo
findings:
  bloqueante: 0
  alto: 0
  medio: 0
  sugestao: 5
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados:
  - achado: "[SUGESTÃO] A6 (parecer pipeline-conteudo, rodada 1) — critério markdownlint 0 issues não reproduzível no repo site (sem config/gate)"
    commit: bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
    teste: "npm run lint:md com .markdownlint-cli2.jsonc espelho do cms; reprodução base x head; --fix 296 -> 7 (5 MD040 + MD036 + MD056)"
  - achado: "[SUGESTÃO] A7 (parecer pipeline-conteudo, rodada 1) — verify-spec-evidence.mjs citado na spec §8 não existe"
    commit: bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae
    teste: "grep verify-spec-evidence na spec -> só a nota A7/DT-002 da linha 448; git ls-files filtrado por verify-spec = vazio em site e cms"
---

# Review `@sec` — `markdownlint-site` (site) — PR #116

- **Card de origem:** `t_cb8dbf30` (achados **A6** e **A7**, `[SUGESTÃO]`, do parecer [`pipeline-conteudo`](./pipeline-conteudo-review.md), rodada 1) · **Issue:** `#107` · **PR:** `estudemarxismo/site#116` (`main` ← `ci/markdownlint-site-t_cb8dbf30`)
- **Head congelado:** `bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` (`ci(lint): política de markdownlint no site + script lint:md (refs #107)`)
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= origin/main`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` — **1 commit**, **5 arquivos**, +87/−1
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026
- **Veredito:** **`APROVADO`** — 0 `[BLOQUEANTE]`, 0 `[ALTO]`, 0 `[MÉDIO]`, 5 `[SUGESTÃO]` (S1–S5, todos com card).
- **Estado do PR no veredito (25/12/2026 20:31 UTC-3):** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `headRefOid=bcad9a0`; CI **12 checks: 9 SUCCESS · 2 SKIPPED** (`Content-only`, `Smoke pós-merge`) · **1 FAILURE** (`GATE 2 — parecer @sec` — esperado: é este parecer que o fecha após entrar na `main`).

## Resumo executivo

O PR resolve os dois achados de origem — e faz isso sem depender de confiança: eu verifiquei cada
gatilho por conta própria, no head `bcad9a0` (worktrees descartáveis em scratch, `node_modules` =
junction do repo principal — mesmo `package.json`/`package-lock.json`; o head só acrescenta 1 linha de
script).

- **A6 (política de markdownlint) — fechado.** `.markdownlint-cli2.jsonc` é **espelho fiel** do
  `estudemarxismo/cms`: comparei os dois arquivos programaticamente (JSONC sem comentários) —
  `config` **idêntico** (`default: true`, MD013/MD033/MD060/MD029/MD028/MD041/MD038 `false`, MD024
  `siblings_only`, MD004 `consistent`), `globs` **idênticos** (`["**/*.md"]`), `ignores` idênticos
  **+** `.astro/**` (o único acréscimo, cache de build do Astro que o `cms` não tem). O script
  `npm run lint:md` = `npx -y markdownlint-cli2@0.24.2` é igual ao do `cms`
  (`estudemarxismo-cms/package.json:29`) — **sem dependência nova** (`package.json` +1 linha; o
  lockfile não muda).
- **A7 (spec §8) — fechado.** A linha `Lint` (`docs/specs/pipeline-conteudo.md:448`) não cita mais
  `verify-spec-evidence.mjs` como critério; a única menção restante é a nota de rastreabilidade
  A7/DT-002 na própria linha. `git ls-files` do `site` e do `cms` filtrado por `verify-spec` = vazio.
- **Medições reproduzidas:** `npm run lint:md` no head → exit 1 · **296 issues em 19 arquivos**
  (exatamente o passivo da DT-001); `--fix` num `git archive` descartável do head → **7 issues
  restantes em 5 arquivos: 5× MD040 + 1× MD036 (`CHANGELOG.md:10`) + 1× MD056
  (`docs/RECONSTRUCAO.md:65`)** — o `--fix` fecha 289 das 296, mas o resíduo **não** é só MD040
  (a DT-001 diz "7× MD040" — ver **S5**); e o diff do `--fix` em
  `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` tem **101 linhas inseridas** (confirma
  "mexe em ~100 linhas"). Docs tocadas: `docs/planning/dividas-tecnicas.md` e
  `docs/specs/pipeline-conteudo.md` = **0 issues**; `CHANGELOG.md` = **41 no head = 41 na base**
  (0 novos).
- **DT-001 registrada com card real:** `docs/planning/dividas-tecnicas.md:9` → `t_beb0b5bf`
  (existe no board, `@infra`, `ready`), com critério de pronto e ordem. DT-002 (resolvida) na linha 10.
- **Decisão (item 4 do card):** **aceito o deferimento do gate (DT-001) como resolução de A6** — ver
  §"Decisão sobre A6".
- **Por que `APROVADO`:** 0 `[BLOQUEANTE]`/`[ALTO]`/`[MÉDIO]`; nenhum segredo; nenhuma mudança de
  runtime/permissão; todos os checks determinísticos verdes no head (tabela §Checks). As 5
  `[SUGESTÃO]` estão com card.

## Escopo do diff (1 commit, 5 arquivos, +87/−1)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.markdownlint-cli2.jsonc` | +55 (novo) | política de lint de Markdown do `site`: `config` espelho do `cms`, `globs` `**/*.md`, `ignores` do `site` (+`.astro/**`) |
| `package.json` | +1 | script `"lint:md": "npx -y markdownlint-cli2@0.24.2"` (sem dependência, sem lockfile) |
| `docs/specs/pipeline-conteudo.md` | +1/−1 | §8 `Lint` → `Lint de Markdown`: `npm run lint:md` + `.markdownlint-cli2.jsonc`; citação a `verify-spec-evidence.mjs` removida (A7) |
| `docs/planning/dividas-tecnicas.md` | +27 (novo) | DT-001 (aberta, card `t_beb0b5bf` — passivo + gate) e DT-002 (resolvida — `verify-spec-evidence.mjs`) |
| `CHANGELOG.md` | +3 | `[Unreleased]` › `Added` ×2 (política, registro de DT) e `Changed` ×1 (spec §8) |

**Escopo cirúrgico:** 5 arquivos, todos do card `t_cb8dbf30` (A6/A7 + docs que a regra do PO exige);
nada removido além da frase do critério errado; nenhum workflow tocado; nenhum segredo; allowlist
`docs/release-paths.txt` intacta (`.markdownlint-cli2.jsonc` e `package.json` estão fora dela — por
isso este PR não é docs-only e exige este parecer). **Issue** `#107` referenciada no commit
(`refs #107`) e no corpo do PR (`Refs #107`).

## Contrato × card `t_cb8dbf30`

| Origem | O que pedia | Verificado no head `bcad9a0` | Situação |
| :--- | :--- | :--- | :--- |
| **A6** `[SUGESTÃO]` (parecer `pipeline-conteudo`) | critério "markdownlint 0 issues" reproduzível no repo: política + comando | `.markdownlint-cli2.jsonc` (config/globs idênticos ao `cms`; ignores + `.astro/**`) + `npm run lint:md` (mesmo comando do `cms`); `npm run lint:md` roda e devolve 296/19 (o passivo documentado) | **OK** |
| **A7** `[SUGESTÃO]` (parecer `pipeline-conteudo`) | remover da spec §8 a citação a `verify-spec-evidence.mjs` (inexistente no `site` e no `cms`) | `docs/specs/pipeline-conteudo.md:448` sem o critério; só a nota A7/DT-002; `git ls-files` sem `verify-spec` nos dois repos | **OK** |
| **DT-001** | dívida registrada com dono e card | `docs/planning/dividas-tecnicas.md:9` → `t_beb0b5bf` (existe, `@infra`); critério de pronto `:16`, ordem `:17`, risco de escopo `:18` | **OK** — ressalva S3 |
| **DT-002** | registrar a resolução de A7 | `docs/planning/dividas-tecnicas.md:10,20-22` ("Resolvida pela correção da spec §8") | **OK** |
| **CHANGELOG** | entrada em `[Unreleased]` | `CHANGELOG.md:38-44` (`Added` ×2, `Changed` ×1) | **OK** |
| **Spec** | não alterar o contrato aprovado além do necessário | diff da spec: só a linha 448 (1 linha); `status: aprovado` e o resto do doc intactos | **OK** |

## Decisão sobre A6 — o gate diferido (DT-001)

**Aceito deferir o gate (DT-001) como resolução de A6; não exijo a limpeza do passivo neste PR.**
Fundamentos:

1. **A6 é `[SUGESTÃO]` e o núcleo dele era a reprodutibilidade**, não o gate bloqueante: "critério
   markdownlint 0 issues não é reproduzível no repo (sem config/gate)". O PR entrega a **política**
   (`.markdownlint-cli2.jsonc`, fiel ao `cms`) e o **comando** (`npm run lint:md`) — o critério
   agora se reproduz: `npm run lint:md` devolve exatamente o número documentado (296/19).
2. **O gate bloqueante nasceria vermelho e travaria qualquer PR**: são 296 issues em 19 arquivos,
   incluindo `CHANGELOG.md` (41) e `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` (70). Ligar o gate
   agora (no `ci.yml` ou no husky) reprovaria até um PR que só acrescenta linha ao CHANGELOG.
3. **O passivo é pago de forma mecânica e foi medido:** o `--fix` resolve 289 das 296; restam 7
   issues em 5 arquivos (5× MD040 + 1× MD036 + 1× MD056 — verifiquei em `git archive` descartável;
   a composição exata do resíduo está em S5). A sequência da DT-001 (limpeza em PR docs-only,
   depois instrumentação do gate) é a correta.
4. **A regra do PO está cumprida:** `[MÉDIO]`/`[SUGESTÃO]` que não bloqueia vira `DT-nn` + card —
   a DT-001 existe em `docs/planning/dividas-tecnicas.md` com dono, critério de pronto, ordem e o
   card `t_beb0b5bf`. Não evaporou.

O que fica registrado como dívida (não bloqueia este range): instrumentar o gate (`ci.yml` job
`quality` + `.husky/pre-commit`) e limpar o passivo — **DT-001**, card **`t_beb0b5bf`** (com as observações S1/S4/S5 abaixo).

## Checks determinísticos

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

Achados de origem (parecer [`pipeline-conteudo`](./pipeline-conteudo-review.md), rodada 1) fechados
por este range:

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| A6 `[SUGESTÃO]` — critério markdownlint não reproduzível no `site` (sem config/gate) | `bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` | `npm run lint:md` = 296 issues / 19 arquivos (passivo da DT-001); `--fix` → 7 issues (5 MD040 + MD036 + MD056); docs tocadas = 0 issues; política idêntica ao `cms` (comparador próprio) |
| A7 `[SUGESTÃO]` — `verify-spec-evidence.mjs` citado na spec §8 (script inexistente) | `bcad9a0be828827f3c5d733b8c87854885d3e6ec8f5f208851d48df74c599bae` | `grep -n verify-spec-evidence docs/specs/pipeline-conteudo.md` → só a nota A7/DT-002 (linha 448); `git ls-files` filtrado por `verify-spec` = vazio em `site` e `cms` |

> Estes fechamentos encerram A6/A7 como `[SUGESTÃO]`; o **gate** que A6 pedia fica na DT-001
> (`t_beb0b5bf`), como decidido em §"Decisão sobre A6".

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[SUGESTÃO]` | `npm run lint:md <arquivo>` não isola (globs do config) — precisa `--no-globs`; documentar/script | `t_068f0dd6` | `@infra` |
| S4 | `[SUGESTÃO]` | `npx -y` baixa/executa do npm a cada run; avaliar `devDependency` exata + `--no-install` na DT-001 | `t_068f0dd6` | `@infra` |
| S2 | `[SUGESTÃO]` | Handoff `t_cb8dbf30`: Accuracy Score ausente, metadata sem `commit`, contagem de checks 10 vs 9 SUCCESS | `t_8a08040f` | `@infra` |
| S3 | `[SUGESTÃO]` | DT-001: alinhar ao formato do PO (módulo, status `aberta`/`em_pagamento`/`quitada`, gatilho objetivo) | `t_7fe2070e` | `@documentador` |
| S5 | `[SUGESTÃO]` | DT-001: resíduo do `--fix` não é "7× MD040" — é 5 MD040 + 1 MD036 + 1 MD056 | `t_7fe2070e` | `@documentador` |
| DT-001 | (dívida registrada) | Limpar passivo (296 issues) + instrumentar gate em `ci.yml`/husky | `t_beb0b5bf` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é config de lint, 1 script e docs. |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado ou armazenado. |
| 3 | PII em logs/URLs/analytics | `OK` | Nenhum log, URL ou beacon novo; o CLI de lint só lê arquivos `.md` do repo e o config não sai da máquina; portal segue sem cookie/analytics de terceiros (inalterado). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `N/A` | Nenhum armazenamento novo (nenhum artefato ou cache publicado). |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Nenhum dado real no diff; experimentos do revisor só com o conteúdo do próprio repo (`git archive` descartável em scratch); nenhuma fixture com dado pessoal. |

## STRIDE

`N/A — risco baixo (triagem sem SIM)`: o PR marca **Não** nas cinco perguntas da triagem (auth,
PII/menor, contrato cross-repo, dinheiro, migração destrutiva) ⇒ `risco_provisorio: baixo` /
`risco_efetivo: baixo`. Superfície: config de lint + script local + docs; nenhum runtime, permissão,
workflow, segredo ou contrato alterado.

## Referências

- Spec `docs/specs/pipeline-conteudo.md` (§8, linha 448) · parecer de origem `docs/reviews/pipeline-conteudo-review.md` (A6/A7)
- `docs/planning/dividas-tecnicas.md` (DT-001, DT-002) · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#116` (head `bcad9a0`) · Issue `estudemarxismo/site#107` · card `t_cb8dbf30`
- Política espelhada: `estudemarxismo-cms/.markdownlint-cli2.jsonc` e `estudemarxismo-cms/package.json`
