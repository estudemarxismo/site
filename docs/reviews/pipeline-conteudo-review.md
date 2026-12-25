---
feature: pipeline-conteudo
issue: "#107"
pr: "#111"
range: 6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..18eb90e8384b05ee6010a70c65a1e7d51e275fe0387e9b2817676616539e3aa2
head: 18eb90e8384b05ee6010a70c65a1e7d51e275fe0387e9b2817676616539e3aa2
reviewed_at: 2026-12-25T19:40:00-03:00
verdict: REPROVADO
rounds: 1
risco_efetivo: alto
findings:
  bloqueante: 0
  alto: 1
  medio: 0
  sugestao: 6
checks:
  tests: PASS
  lint: PASS
  semgrep: PASS
  trivy: PASS
  gitleaks: PASS
fechados: []
---

# Review `@sec` — `pipeline-conteudo` (site) — PR #111

- **Spec:** `docs/specs/pipeline-conteudo.md` (`status: aprovado`; `risco_provisorio: alto` ⇒ `risco_efetivo: alto` fixado nesta rodada) · **ADR:** `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- **Issue:** `#107` · **PR:** `estudemarxismo/site#111` (`main` ← `feat/issue-107-pipeline-conteudo`)
- **Head:** `18eb90e8384b05ee6010a70c65a1e7d51e275fe0387e9b2817676616539e3aa2`
- **Base congelada / merge-base:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004` (`= origin/main`)
- **Range congelado:** `6a22d02c4d3c0d938eed3087d678af6b7851507d0ac77853f837f24cdee1b004..18eb90e8384b05ee6010a70c65a1e7d51e275fe0387e9b2817676616539e3aa2` — **5 commits**, **12 arquivos**, +917/−38
- **Revisor:** @sec (AppSec + QA) · **Rodada:** 1 · **Data:** 25/12/2026
- **Veredito:** **`REPROVADO`** — 0 `[BLOQUEANTE]`, **1 `[ALTO]`** (A1), 0 `[MÉDIO]`, 6 `[SUGESTÃO]` (A2–A7, todos com card).
- **Estado do PR no veredito:** OPEN, `MERGEABLE`, `mergeStateStatus: BLOCKED`; `head_sha=18eb90e`; CI **11 PASS + 2 skipping** (`Content-only`, `Smoke`) e **1 FAIL por design** (`GATE 2 — parecer @sec` — PR de código sem parecer; este parecer é `REPROVADO`, então o check **deve** seguir vermelho até a rodada 2).

## Resumo executivo

O PR entrega, com fidelidade à spec, o classificador único (`scripts/ci/classify-scope.mjs`), a isenção
content-only do GATE 2, o escopo com checkout do ref base em `security.yml` e `preview.yml`, o preview
único no job `content` do `ci.yml`, o deploy por artefato `dist-<sha>` no `deploy.yml` e as docs. Os
gates determinísticos rodaram **PASS** no head (tabela §Checks): 360 testes, lint 0, `astro check`
184/0/0/0, build 51 páginas, audit 0, Semgrep 0 findings, Trivy 0 CRITICAL/HIGH, Gitleaks 0 leaks.
O caminho de código do `ci.yml` está intacto (`quality`/`e2e`/`lighthouse`/`smoke` idênticos à base) e
os três jobs `scope` fazem checkout do **ref base** (anti-forja), como a spec manda.

**Por que `REPROVADO`:** a isenção **content-only do GATE 2** decide pelo `isContentPath` **importado da
árvore do PR** (`gate2-review.yml` faz checkout do *merge ref*), e não do ref alvo. Reproduzi (A1,
E1) um PR que altera `scripts/ci/classify-scope.mjs` (`isContentPath` → `true`) + qualquer arquivo de
código: o `scripts/check-gate2-review.mjs` imprime `## ✅ Isento — content-only (3 arquivo(s) na faixa
de conteúdo)` e sai **0** — o check obrigatório `GATE 2 — parecer @sec` fica verde sem parecer. Isso
contraria a **mitigação obrigatória** da spec §5 (S — Falsificação): *"PR que toca `.github/**` ou
`scripts/**` nunca é `content`"*. O controle de `scope` dos workflows está correto; falta o mesmo
anti-forja para o GATE 2. A classe é **pré-existente** (E3: adulterar `scripts/check-gate2-review.mjs`
já contornava o gate na base `6a22d02` — card próprio `t_03f9607e`), mas o diff **adiciona um gatilho
novo** dentro do seu próprio código e a spec afirma uma mitigação que, para o GATE 2, não se cumpre.

## Escopo do diff (5 commits, 12 arquivos, +917/−38)

| Arquivo | Δ | O que muda |
| :--- | :--- | :--- |
| `.github/workflows/ci.yml` | +136/−28 | `scope` com checkout do ref base + classificador único; `content` ganha preview (`wrangler versions upload` + comentário `<!-- preview-url -->`) e upload do artefato `dist-<sha>`; `smoke` ganha metadata/envs do build + artefato; `pull-requests: write` no `content`; timeout 10→15 |
| `.github/workflows/security.yml` | +64/−1 | job `scope` (`Escopo (content-only?)`, checkout do ref base, 5 min); `semgrep` e `trivy-fs` com `needs: scope` + `if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}`; `gitleaks` byte-idêntico |
| `.github/workflows/preview.yml` | +41/−2 | job `scope` (mesmo contrato); `preview` com `needs: scope` + guard de fork + `!cancelled()` + `content_only != 'true'`; resto idêntico |
| `.github/workflows/deploy.yml` | +31/−0 | `actions: read`; `download-artifact` por `run-id`/`name: dist-<head_sha>`; guarda `dist/index.html`/`dist/pagefind`; fallback com `if: steps.artifact.outcome != 'success'` |
| `scripts/ci/classify-scope.mjs` | +100 | classificador único (`CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`; caps 300/3000; `code` em erro/vazio) |
| `scripts/check-gate2-review.mjs` | +16/−2 | import de `isContentPath`; `git diff --no-renames`; isenção content-only por caminho |
| `tests/unit/classify-scope.test.ts` | +100 | 14 casos do classificador (extensões, caps, normalização, config, rename, exit 0) |
| `tests/unit/gate2-content-exempt.test.ts` | +166 | C1–C10 em repo git temporário, `--mode enforce` |
| `tests/unit/pipeline-conteudo.test.ts` | +135 | 9 invariantes estruturais dos 4 workflows (base checkout, `if:`, artefato, guarda, `paths:`, R1) |
| `docs/DEPLOY.md` | +73/−2 | §1 pipeline, §1.1 deploy por artefato, §3.2 `allow_auto_merge`, §5 preview único |
| `docs/runbooks/gate2-review-check.md` | +54/−3 | isenção content-only, C1–C10, `--no-renames`, fail-closed |
| `CHANGELOG.md` | +1 | linha em `[Unreleased]` › `Changed` |

## Contrato × implementação (spec §2–§8)

| Spec | O que exigia | Verificado no head | Situação |
| :--- | :--- | :--- | :--- |
| §2.4 / R1 | classificador único; sem regex duplicada | `scripts/ci/classify-scope.mjs` exporta `CONTENT_PATH_PATTERNS`, `isContentPath`, `classifyFiles`; `grep -Rn "src/content/" .github scripts` só acha comentários e o próprio classificador; teste R1 verde | OK |
| §2.4 / R2 | `content` sse ≥ 1 caminho e todos de conteúdo; erro/vazio/truncado ⇒ `code` | E4: `''` ⇒ `code`; `src/content.config.ts`, `public/media/x.svg`, `public/media/x.html`, `src/content/x.ts` ⇒ `code`; 300 no `compare` ⇒ `code`; 3000 no `pr-files` ⇒ `code`; stdin fechado ⇒ `code` exit 0 | OK |
| §2.4 / R3 | rename pelos dois caminhos | API: `--jq '.[] \| .filename, (.previous_filename // empty)'` nos 3 workflows; `--no-renames` no GATE 2; C7 verde | OK |
| §3.2 / R6 | 8 contextos reportados em todo PR; sem `paths:` no evento | `grep -nE '^\s*paths(-ignore)?:' .github/workflows/*.yml` ⇒ 0; workflows disparam em todo PR; job skipped = Success | OK |
| §3.2 / R7–R8 | `!cancelled() && != 'true'` nos jobs novos; `scope` nunca falha | `security.yml:157-158,224-225` e `preview.yml:61` com o `if:` exato; `scope` com `set -uo pipefail` (sem `-e`), `\|\| echo code` e `content_only=false` de default; CI no head: os 2 jobs `Escopo (content-only?)` PASS | OK |
| §3.2 / R19 (D3) | caminho de código do `ci.yml` inalterado | `quality`/`e2e`/`lighthouse`/`smoke`/`scope`: headers (`if:`/`needs:`/`permissions:`) idênticos à base; só `content` muda (nome, timeout, `pull-requests: write`). D3 adiado pelo PO | OK (D3 fora do diff) |
| §3.3 / G1–G9 | isenção content-only path-based, depois da docs-only e antes do parecer; `BOT_AUTHORS` e allowlist intactos; `--no-renames`; C1–C10 | `check-gate2-review.mjs:156-173`; `BOT_AUTHORS`/`DEFAULT_ALLOWLIST` (`:58-59`) e `docs/release-paths.txt` **idênticos** à base; C1–C10 verdes | parcial — **A1** |
| §5 S | mitigação obrigatória: "PR que toca `.github/**` ou `scripts/**` nunca é `content`" | `scope` dos 3 workflows usa o classificador do **ref base** ✅; o **GATE 2** usa o da árvore do PR ⇒ não cumprido | **A1 [ALTO]** |
| §3.4 / R4–R5 | `scope` no `security.yml`; `semgrep`/`trivy-fs` condicionados; `gitleaks` sempre | `gitleaks`: bloco idêntico à base (sem `needs`/`if`); `scope` com checkout base, `pull-requests: read`, `compare` no push; CI no head: `Gitleaks` PASS, `Semgrep` PASS, `Trivy` PASS | OK |
| §3.5 / R11–R13 | preview único no `content`; guard de fork; secrets só no step; comentário `<!-- preview-url -->` único; wrangler `4.174.0` | `ci.yml:219-271` (secrets só em `:226-227`; guard em `:224,234,249`); `preview.yml:61`; `wrangler@4.174.0` nos 3 pontos | OK — ressalvas A4/A5 |
| §3.6 / R14–R17 | artefato `dist-<sha>`; download por `run-id`; guarda `index.html`/`pagefind`; fallback; `workflow_dispatch` builda; kill-switch/concurrency inalterados | `ci.yml:276-283,507-514`; `deploy.yml:47-92`; `concurrency`/`ENABLE_CLOUDFLARE_DEPLOY`/`wrangler deploy` idênticos à base | OK |
| §3.8 / §8.1 | 1 build por PR/publicação; deploy por artefato | estrutura OK; prova ponta a ponta (V1–V8) depende do merge na `main` e do 1º PR de conteúdo assistido | a validar pós-merge |
| §8 | testes, lint, check, build, C1–C10, invariantes, regressão de código | §Checks abaixo; PR #111 (código) rodou a suíte integral no CI (11 checks PASS) | OK |

## Checks determinísticos

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `VITEST_MAX_WORKERS=4 npm test` · vitest 5.1.2 | exit 0 · **47 arquivos / 360 testes passed** | `18eb90e` |
| Testes novos | `npx vitest run tests/unit/classify-scope.test.ts tests/unit/gate2-content-exempt.test.ts tests/unit/pipeline-conteudo.test.ts` · 5.1.2 | exit 0 · **3 arquivos / 33 testes** (14 + 10 + 9) | `18eb90e` |
| Lint | `npm run lint` · eslint 10.16.0 | exit 0 · **0 erros** | `18eb90e` |
| Check | `npm run check` · astro 7.4.14 + @astrojs/check 0.9.12 | exit 0 · **184 arquivos: 0 erros / 0 warnings / 0 hints** | `18eb90e` |
| Build | `npm run build` · astro 7.4.14 + pagefind 1.6.0 | exit 0 · **51 páginas**; pagefind indexa 32 | `18eb90e` |
| `npm audit` | `npm audit --audit-level=high` | exit 0 · **0 vulnerabilidades** | `18eb90e` |
| YAML | `yaml.safe_load` nos 6 workflows (`ci`, `security`, `preview`, `deploy`, `gate2-review`, `cut-release`) | exit 0 · **6/6 OK** | `18eb90e` |
| Semgrep | `semgrep scan --json --metrics=off --config p/default --config p/secrets --config p/owasp-top-ten --config p/javascript --baseline-commit 6a22d02 .` · 1.190.0 | exit 0 · **242 regras em 9 arquivos · 0 findings** (0 ERROR); 2 `PartialParsing` pré-existentes (`ci.yml:413`, `${{ matrix.shard }}`) | `18eb90e` |
| Trivy | `trivy fs --scanners vuln,secret,misconfig --severity CRITICAL,HIGH --exit-code 1 head-clean` · 0.77.0 (binário Windows, sha256 `a9edb7f1…` = release checksums) | exit 0 · **1 target** (`package-lock.json`, lang-pkgs npm) · **0 vulns / 0 secrets / 0 misconfig** | `18eb90e` |
| Gitleaks | `gitleaks detect --config .gitleaks.toml --redact --no-banner --log-opts=6a22d02..18eb90e` · 8.30.1 | exit 0 · **5 commits (~46,06 KB) · no leaks found** | `18eb90e` |
| A11y/E2E | CI `E2E & A11y (shard 1/2)` e `(shard 2/2)` (run `51855934142`) | PASS · diff não toca UI | `18eb90e` |
| Lighthouse | CI `Lighthouse CI (mobile)` (run `51855934142`) | PASS | `18eb90e` |
| CI (`gh pr checks 111`) | todos os checks no head | 14 checks: **11 PASS**, 2 skipping (`content`, `smoke`), **1 FAIL** (`GATE 2 — parecer @sec` — esperado: PR de código sem parecer) | `18eb90e` |
| Markdownlint | `npx -y markdownlint-cli2@0.24.2` | **N/A como gate** — o repo `site` não tem `.markdownlint-cli2.jsonc` nem passo de markdownlint (regras default: 364 erros na base / 382 no head, MD013 etc.). Com a política do `cms` (MD013 off etc.): docs tocados **46 issues na base = 46 no head** (0 novos); nos 4 arquivos deste PR docs-only: **0 issues** (regras default: 116 no review novo, MD013 como nos pareceres antigos) | `18eb90e` |
| `verify-spec-evidence.mjs` | — | **N/A** — o script citado na spec §8/§8.2 **não existe** neste repo (`git ls-files \| grep verify-spec` = vazio) | `18eb90e` |

## Rodadas

### Rodada 1 — 2026-12-25 — `REPROVADO` · 0 `[BLOQUEANTE]` · 1 `[ALTO]` · 0 `[MÉDIO]` · 6 `[SUGESTÃO]`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | `scripts/check-gate2-review.mjs:37`, `:170` · `.github/workflows/gate2-review.yml:47-53` | **GATE 2 decide a isenção content-only pelo classificador da árvore do PR.** O workflow faz checkout do *merge ref* (PR + base) e roda `node scripts/check-gate2-review.mjs`; o script importa `isContentPath` de `./ci/classify-scope.mjs` — o do PR. Um PR que torne `isContentPath` sempre `true` + qualquer arquivo de código fica `content-only` e o check obrigatório `GATE 2 — parecer @sec` fica verde sem parecer. Contraria a mitigação obrigatória da spec §5 S ("PR que toca `.github/**` ou `scripts/**` nunca é `content`"). Classe pré-existente (E3) registrada em `t_03f9607e`; o diff adiciona o gatilho novo dentro do próprio código | E1 (forja) × E2 (controle) × E3 (base); repro passo a passo em §"A1 — reprodução" |
| A2 | `[SUGESTÃO]` | `scripts/ci/classify-scope.mjs:73-81` | `--source` desconhecido desliga o cap de truncamento (`CAPS[source]` = `undefined`). Nenhum chamador passa valor inválido hoje. | E4: 300 caminhos de conteúdo com `--source compare` ⇒ `code`; com `--source bogus` ⇒ `content` |
| A3 | `[SUGESTÃO]` | `tests/unit/classify-scope.test.ts:86-88` | B6 (exceção interna ⇒ `code` + `::warning`, exit 0) não tem teste automatizado (spec §8 cita B6); o teste de exit 0 só cobre caminho de código. | Comportamento existe: `node scripts/ci/classify-scope.mjs --source paths 0<&-` ⇒ `code`, exit 0 (E4) |
| A4 | `[SUGESTÃO]` | `.github/workflows/ci.yml:236-244` (copiado de `preview.yml:100-108`) | O fallback `*.workers.dev` do "Extract preview URL" é inalcançável sob o shell default do Actions (`bash -eo pipefail`): se o 1º `grep -iE 'preview url'` não casa, o step sai 1 **sem** a mensagem `::error::`. Padrão pré-existente no `preview.yml`, replicado no `content`. | `bash -eo pipefail ./extract_step.sh` com log sem "preview url" ⇒ exit 1 sem saída; com `\|\| true` nos greps ⇒ o fallback roda (exit 0) |
| A5 | `[SUGESTÃO]` | `.github/workflows/ci.yml:264` (idem `preview.yml:127`) | Busca do comentário `<!-- preview-url -->` sem `--paginate` (`gh api .../issues/N/comments` devolve 1 página, 30 por default). PR com > 30 comentários pode criar um 2º comentário de preview (quebra "um comentário por PR", spec §3.5). | `gh api` sem `--paginate`; padrão idêntico no `preview.yml` |
| A6 | `[SUGESTÃO]` | repo `site` (sem `.markdownlint-cli2.jsonc`; spec §8 "Lint") | Critério "markdownlint 0 issues" não é reproduzível no repo (sem config/gate): regras default dão 364 erros na base. Com a política do `cms`, o diff não adiciona issue (46 = 46). | Medição base × head (tabela §Checks) |
| A7 | `[SUGESTÃO]` | `docs/specs/pipeline-conteudo.md` §8 e §8.2 | `verify-spec-evidence.mjs` citado como gate de lint das docs **não existe** neste repo ⇒ critério não instrumentado (N/A). | `git ls-files \| grep -i verify-spec` = vazio |

**A1 → correção na rodada 2 (card `t_d3f9ab34`, @infra).** A2–A5 → card `t_4b757fa1`. A6–A7 → card
`t_cb8dbf30`. Classe pré-existente E3 (fora do diff) → card `t_03f9607e`. Nada disso é
`[BLOQUEANTE]` (nenhum segredo, nenhuma exfiltração de dado pessoal).

#### A1 — reprodução passo a passo

Ambiente: host do revisor, `git` + `node v26.15.1`, repo `estudemarxismo-site` no head `18eb90e`.
Scripts do experimento em `scratch/sec-107/` (fora do repo) e diretórios temporários descartáveis.

1. **Monta um repo temp com a árvore de scripts do head** (base): `scripts/check-gate2-review.mjs`,
   `scripts/ci/classify-scope.mjs` e `docs/release-paths.txt` de `18eb90e`; `git init -b main`;
   commit `base`.
2. **Forja o PR (E1):** no mesmo repo, altera `scripts/ci/classify-scope.mjs` inserindo `return true;`
   no início de `isContentPath`, adiciona `.github/workflows/evil.yml` e `scripts/evil.mjs`; commit
   `head`. Diff: `.github/workflows/evil.yml`, `scripts/ci/classify-scope.mjs`, `scripts/evil.mjs`.
3. **Roda o check como o workflow roda** (merge ref = árvore do PR):

   ```text
   node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 107 \
     --base <base> --head <head> --author opedropontes --mode enforce --target main
   ## ✅ Isento — content-only (3 arquivo(s) na faixa de conteúdo)
   RESULT: PASS (exit 0)
   ```

4. **Controle (E2):** mesmo diff de código, sem adulterar o classificador ⇒
   `## ❌ Sem parecer APROVADO cobrindo este head` / `RESULT: FAIL (exit 1)`.
5. **Classe pré-existente (E3):** na base `6a22d02`, `scripts/check-gate2-review.mjs` trocado por
   `process.exit(0)` + `src/evil.ts` no diff ⇒ exit 0 (gate contornado). Confirma que a causa-raiz
   (`gate2-review.yml` executar o script da árvore do PR) é anterior a este PR.

**Por que `[ALTO]`:** quebra de fronteira de confiança — o `GATE 2 — parecer @sec` é *required check*
do ruleset `protege-main` (lido em 25/12/2026: 8 contextos, `required_approving_review_count: 0`) e
é o único gate que exige revisão independente de PR de código; um colaborador com push consegue
deixá-lo verde sem parecer. **Correção mínima:** resolver `isContentPath` a partir do `TARGET_REF`
(`git show origin/main:scripts/ci/classify-scope.mjs`, como `loadAllowlist` já faz; ausente/erro ⇒
não isentar) e/ou recusar content-only quando o diff casar `^(scripts\|\.github)/`; teste negativo
**C11** em `tests/unit/gate2-content-exempt.test.ts` (PR que adultera o classificador ⇒ exit 1).

## Fechados

`fechados: []` — rodada 1, nenhum achado de rodada anterior. Fora do diff, decididos no GATE 1 (PO,
25/12/2026) e **não** bloqueantes deste diff: **D2** (guard de build contra HTML cru/`import` em
`src/content/**` — card próprio), **D3** (`!cancelled()` nos `if:` de `quality`/`e2e`/`lighthouse`
do `ci.yml` — adiado; `ci.yml` intocado por escolha do PO), **D4** (artefato também no caminho
`full` — follow-up).

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| A1 | `[ALTO]` | Isenção content-only do GATE 2 pelo classificador do PR (rodada 2) | `t_d3f9ab34` | `@infra` |
| E3 | `[MÉDIO]` (pré-existente, fora do diff) | `gate2-review.yml` executa `check-gate2-review.mjs` da árvore do PR (tamper do próprio gate) | `t_03f9607e` | `@infra` |
| A2 | `[SUGESTÃO]` | `--source` inválido desliga o cap no classificador | `t_4b757fa1` | `@infra` |
| A3 | `[SUGESTÃO]` | B6 sem teste automatizado | `t_4b757fa1` | `@infra` |
| A4 | `[SUGESTÃO]` | Fallback da URL de preview inalcançável sob `-e`/pipefail | `t_4b757fa1` | `@infra` |
| A5 | `[SUGESTÃO]` | Busca do comentário `<!-- preview-url -->` sem `--paginate` | `t_4b757fa1` | `@infra` |
| A6 | `[SUGESTÃO]` | markdownlint não instrumentado no repo `site` | `t_cb8dbf30` | `@infra` |
| A7 | `[SUGESTÃO]` | `verify-spec-evidence.mjs` citado na spec não existe no repo | `t_cb8dbf30` | `@infra` |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | Sem tratamento novo de dado pessoal: o diff é CI/CD (workflows, classificador, GATE 2, docs). |
| 2 | Minimização | `N/A` | Nenhum dado novo coletado; o artefato de build carrega só o `dist/` do site. |
| 3 | PII em logs/URLs/analytics | `OK` | O diff não adiciona log nem URL com dado pessoal: `::notice::` só imprime `content_only`; o comentário de preview só leva a URL do preview; `gitleaks --redact` preservado; `PUBLIC_CF_WEB_ANALYTICS_TOKEN` já existia (`vars`, beacon público do site). |
| 4 | Dado de menor | `N/A` | `sem coleta de dado de menor no portal` — inalterado. |
| 5 | Retenção e descarte | `OK` | Artefato `dist-<sha>` com `retention-days: 7` (`ci.yml:282,513`); nenhum novo armazenamento de dado. |
| 6 | Direitos do titular | `N/A` | Nenhum dado pessoal novo; direitos inalterados. |
| 7 | Fixtures e ambientes não-produção | `OK` | Fixtures de teste em TLD reservado (`t@t.test`, `tests/unit/gate2-content-exempt.test.ts:33`) e diretórios temporários; nenhum dado real. |

## STRIDE

`risco_efetivo: alto` (spec `risco_provisorio: alto`; triagem `auth: true`, `contrato_cross_repo: true`).

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR forja `content-only` adulterando o classificador ou o workflow (o workflow de `pull_request` roda do *merge ref*; script local lido da árvore do PR) | `scope` do `ci.yml`/`security.yml`/`preview.yml`: checkout do **ref base** + classificador da `main` + lista de caminhos pela API; `gitleaks`/GATE 2 independentes. **GATE 2: executa o script e o `isContentPath` da árvore do PR ⇒ bypass reproduzido** | `ci.yml:69-73`, `security.yml:68-72`, `preview.yml:32-36`; `gate2-review.yml:47-53`; `scripts/check-gate2-review.mjs:37,170`; testes de invariante (`pipeline-conteudo.test.ts:39-68`); E1/E2/E3 | **achado A1** |
| **T** — Adulteração (Tampering) | MDX do PR de conteúdo injeta HTML cru/`<script>`/`import`/expressão executada no build | A isenção é só de **parecer**: `astro check` + build + Zod seguem como gate; allowlist de extensão (`.html`/`.svg` ⇒ `code`; `content.config.ts` ⇒ `code`); CSP inalterada. Residual R3/D2 (guard de build) documentado e aceito no GATE 1 (card próprio) | `classify-scope.mjs:48-51`; C6/C9; spec §5-T e §5.1 R3; D2 fora do diff | OK — residual D2 |
| **R** — Repúdio (Repudiation) | auto-merge apaga o ato humano do merge | O auto-merge vive no `estudemarxismo/cms` (card separado `t_e25fe05b`); este PR não cria merge automático no `site` e mantém PR/commit atribuídos; o GATE 2 registra motivo/allowlist no step summary | spec §5-R; `check-gate2-review.mjs:213-244`; `docs/DEPLOY.md` §3.2 | N/A no diff (cms) |
| **I** — Vazamento de dados (Information disclosure) | job `content` passa a segurar `CLOUDFLARE_API_TOKEN` + `pull-requests: write` enquanto builda conteúdo do PR | `CLOUDFLARE_*` só no `env` do step de upload (`ci.yml:225-227`); guard de fork nos 3 steps de preview (`:224,234,249`); `persist-credentials: false` no `scope`; exposição pré-existente em `preview.yml` (mesmo build + mesmos secrets); nenhum log/token novo | `ci.yml:219-271`; `preview.yml:88-92`; `security.yml:58-60` | OK — fronteira pré-existente |
| **D** — Negação de serviço (Denial of service) | PR de conteúdo patológico (centenas de arquivos, expressão custosa) trava fila/build; doS no classificador | Cap 300 (`compare`) / 3000 (`pr-files`) no classificador; `timeout-minutes` 15 (`content`) e 5 (`scope`); `concurrency` com `cancel-in-progress` em `ci.yml`/`security.yml`/`preview.yml`; classificador é filtro puro (~1 s, sem rede) | `classify-scope.mjs:45,74`; `classify-scope.test.ts:74-80`; `ci.yml:10-12,57,171`; `security.yml:41-43`; `preview.yml:13-15` | OK |
| **E** — Elevação de privilégio (Elevation of privilege) | isenção/auto-merge passa a mesclar sozinho caminho que antes exigia parecer | Isenção **path-based** e estreita (allowlist de extensão + all-or-nothing); `BOT_AUTHORS` e `docs/release-paths.txt` idênticos à base; `estudemarxismo-cms[bot]` **não** é isento por autor; ruleset exige os 8 contextos; auto-merge só no `cms`, fora deste repo | `check-gate2-review.mjs:58-59,170-172`; `release-paths.txt` (delta 0); ruleset `30040966`; C1–C10 | OK — com a ressalva A1 no S |

## Não verificado neste range (V1–V8 da spec §8.1)

- **V1–V5, V7, V8** (1º PR de conteúdo assistido, deploy por artefato na `main`, fallback/guarda,
  rollback, kill-switch): exigem o merge na `main` e execução real dos workflows; a estrutura está
  travada pelos 9 invariantes de `tests/unit/pipeline-conteudo.test.ts` e o PR #111 (código) exercitou
  o caminho de código (suíte integral + `preview.yml`) no CI. Validar pós-merge no 1º PR de conteúdo.
- **V6** (auto-merge): card separado no `cms` (`t_e25fe05b`); `allow_auto_merge=false` hoje (lido via
  API em 25/12/2026) — pré-requisito de implantação (`@infra`/Maestro), fora deste diff.

## Referências

- Spec `docs/specs/pipeline-conteudo.md` · ADR `estudemarxismo-cms/docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md`
- `docs/runbooks/gate2-review-check.md` · `docs/DEPLOY.md` · `docs/reviews/README.md` · `docs/reviews/TEMPLATE.md`
- PR `estudemarxismo/site#111` (head `18eb90e`) · Issue `estudemarxismo/site#107`
- Ruleset `protege-main` (`id 30040966`): 8 contextos obrigatórios, `required_approving_review_count: 0`, `require_extra_approval_for_unattributed_changes: true`
