# Changelog — estudemarxismo.com.br (Atlas Dialético)

Todas as mudanças relevantes deste projeto são documentadas neste arquivo.

O formato segue o **[Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)** e o
**[Versionamento Semântico](https://semver.org/lang/pt-BR/)** (`v0.y.z` enquanto a
plataforma estiver em beta — ver
[`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md)).

## Como ler este arquivo

- Cada marco histórico é rastreável ao histórico do Git (`git log`); os hashes curtos
  entre parênteses apontam para os commits correspondentes em
  [`estudemarxismo/site`](https://github.com/estudemarxismo/site).
- A seção **[Unreleased]** concentra o que ainda não foi versionado. Todo Pull Request
  de `feat`/`fix` deve adicionar a sua linha ali (ver
  [`CONTRIBUTING.md`](CONTRIBUTING.md#política-de-changelog-e-releases)).
- As **Releases** (`v0.y.z`) são criadas por tag anotada + notas geradas
  automaticamente a partir dos **commits reais** (`Conventional Commits`,
  agrupados por tipo) via `.github/workflows/cut-release.yml`
  (`scripts/gen-release-notes.sh` → `gh release create --notes-file`).

---

## [Unreleased]

> Vazio por construção: as versões **0.2.1 → 0.6.0** abaixo foram promovidas a
> partir do histórico real (`git log`) e cada entrada cita o commit de origem.
> Todo PR de `feat`/`fix` volta a adicionar a sua linha aqui.
>
> **Gap de versão:** a `0.5.1` existiu no `package.json` (bump de patch do #74,
> commit `123ce48`, 20/12/2026), mas nunca teve seção, tag nem release — o que
> estava sob ela foi consolidado em `[0.6.0]`.

### Added

<!-- Novas funcionalidades. -->
- **Política de lint de Markdown no `site` (`#107`, achado A6 do parecer `pipeline-conteudo`):** o repositório passa a pinar a política de markdownlint em [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc) — espelho do `estudemarxismo/cms` (mesmas regras de documentação PT-BR: MD013/MD033/MD060/MD029/MD028/MD041/MD038 off, MD024 `siblings_only`, MD004 `consistent`) — com `ignores` próprios do `site` (`node_modules`, `dist`, `.astro`, `test-results`, `playwright-report`, `coverage`, `AGENTS.md`), e expõe o script `npm run lint:md` (`npx -y markdownlint-cli2@0.24.2`, sem dependência nova). Isso torna **reproduzível** o critério de lint da spec §8, que antes citava um comando sem configuração no repo. O **gate** (rodar `lint:md` no `ci.yml`/husky) e o passivo pré-existente (**296 issues** em 19 arquivos sob a política) ficam registrados em [`docs/planning/dividas-tecnicas.md`](docs/planning/dividas-tecnicas.md) (DT-001).
- **Registro de dívidas técnicas do portal (`docs/planning/dividas-tecnicas.md`):** novo doc para rastrear decisões adiadas/condicionadas com dono e critério de pronto, espelhando os cards do Kanban dos agentes. Estreia com a DT-001 (passivo do markdownlint + gate) e a DT-002 (`verify-spec-evidence.mjs` inexistente — resolvida pela correção da spec §8).

### Changed

<!-- Mudanças em funcionalidades existentes. -->
- **PR template do `site`: campo `Accuracy Score 0–100` obrigatório no corpo do PR (`t_1bead44b`).** [`.github/pull_request_template.md`](.github/pull_request_template.md) ganha a subseção `### Accuracy Score` dentro de `## Evidência de checks`, com a fórmula do contrato de handoff `@infra` (regra do PO 22/12/2026 — ver skill `kanban-team-tracking`, §"Handoff de entrega (@infra)"): o score passa a nascer com o template em vez de depender só da disciplina do worker, fechando a causa-raiz mecânica dos achados **S2** (`docs/reviews/markdownlint-site-review.md`) e **S9**. Sem mudança de comportamento de CI (template-only).
- **Faixa de conteúdo no CI/CD (`#107`):** mudanças só em `src/content/**` + `public/media/**` ganham um pipeline próprio — classificador único ([`scripts/ci/classify-scope.mjs`](scripts/ci/classify-scope.mjs)) compartilhado por `ci.yml`/`security.yml`/`preview.yml` e lido do ref alvo pelo GATE 2; isenção **content-only** no GATE 2 (por caminho, sem parecer `@sec`); `semgrep`/`trivy-fs` pulados em content-only (o `gitleaks` roda sempre); **1 build por PR** (preview no job `content` do `ci.yml`, com `preview.yml` fora do content-only); e **deploy por artefato** (`dist-<sha>` publicado na `main` e baixado pelo `deploy.yml` sem rebuild). Detalhes em [`docs/DEPLOY.md`](docs/DEPLOY.md) e [`docs/runbooks/gate2-review-check.md`](docs/runbooks/gate2-review-check.md).
- **Gate de lint de Markdown instrumentado no CI e no husky (DT-001, refs #107):** o passo `npm run lint:md` passa a rodar no job `quality` de [`.github/workflows/ci.yml`](.github/workflows/ci.yml) e no [`.husky/pre-commit`](.husky/pre-commit) (política pinada em [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc), via `npx -y markdownlint-cli2@0.24.2` — sem dependência nova). O passivo de **296 issues** em `docs/**` e `CHANGELOG.md` foi zerado num PR docs-only (normalização mecânica: linhas em branco ao redor de headings/listas/fences, URLs nuas em `<...>`, fences com linguagem); a referência histórica `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md` entra em `ignores` — não reformatamos histórico sem confirmação do PO.
- **Lint de Markdown — escopo por arquivo e decisão de pin do CLI (`t_068f0dd6`, achados S1/S4 do parecer `markdownlint-site`):** novo script `npm run lint:md:file -- <arquivos>`, que passa `--no-globs` ao markdownlint-cli2 e linta **só** os arquivos dados. Motivo: `npm run lint:md -- <arquivo>` **não** restringe o escopo — os argumentos posicionais **somam-se** ao `globs` `["**/*.md"]` do config e a árvore inteira é lintada —, o que impedia medir o critério "0 issues nas docs tocadas" da spec §8 isoladamente. A decisão de **manter o CLI via `npx -y markdownlint-cli2@0.24.2`** (paridade com `estudemarxismo/cms`, sem `devDependency`) e o gatilho de revisão (espelhar o `cms` se ele migrar para `devDependency` + `--no-install`) ficaram registrados em [`docs/planning/dividas-tecnicas.md`](docs/planning/dividas-tecnicas.md) (DT-001).
- **Spec `pipeline-conteudo` §8 — critério de lint corrigido (`#107`, achado A7):** a linha `Lint` citava `verify-spec-evidence.mjs` (0 problemas), um script que **não existe** neste repositório nem no `cms`; a citação foi removida e o critério passou a referenciar o comando pinado (`npm run lint:md` + `.markdownlint-cli2.jsonc`).
- **CI: re-baseline do LCP de `/analises/` no Lighthouse (`t_cbc0162c`).** O limite de `largest-contentful-paint` de `/analises/` sobe de `4 500` para `5 000 ms` em [`lighthouserc.json`](lighthouserc.json). O baseline local de 16/12/2026 (~3 910 ms) subiu para **~4 505 ms** nos runners do GitHub, deixando o check obrigatório `Lighthouse CI (mobile)` vermelho em qualquer PR de código — inclusive PRs que não tocam a página (ex.: `site#87`, run `50738997712`) — sem regressão real (`_astro/*` 63/63 com `sha256` idêntico entre base e head). Novo limite = baseline do runner + ~11 %, dentro da regra de calibração “baseline + 10–20 %”. Detalhes e medições em [`docs/DEPLOY.md`](docs/DEPLOY.md) §6.

### Fixed

<!-- Correções de bugs. -->

- **Preview: lookup do comentário `<!-- preview-url -->` sem `| head -n1` a jusante do `gh` (`#107`, `#129`).** Nos jobs `content` (`.github/workflows/ci.yml`) e `preview` (`.github/workflows/preview.yml`), o `gh api --paginate … --jq '… | .id' | head -n1` sob `set -euo pipefail` derrubava o step com SIGPIPE/141 quando havia mais de um comentário de preview e o `gh` ainda escrevia na página seguinte. O lookup passa a capturar todos os ids em `comment_ids` e extrair o 1º em bash puro (`comment_id="${comment_ids%%$'\n'*}"`), sem pipe a jusante; invariante em [`tests/unit/pipeline-conteudo.test.ts`](tests/unit/pipeline-conteudo.test.ts).
- **`npm run lint:md:file` deixa de ser fail-open quando não há alvo (`t_2e683727`, achado S10 do parecer `markdownlint-site`):** com `--no-globs`, o markdownlint-cli2 0.24.2 sai com **exit 0** e imprime `Linting: 0 files` · `0 issues in 0 files` quando não recebe arquivo algum — um script de lint "verde" sem lintar nada, o que permitia medir o critério "0 issues nas docs tocadas" da spec §8 com falso positivo se o chamador esquecesse os arquivos ou errasse um caminho. O script agora passa por [`scripts/lint-md-file.mjs`](scripts/lint-md-file.mjs), um guard **fail-closed** que falha (exit 2) se não houver arquivo posicional ou se algum caminho não existir e só então delega ao CLI pinado (`node scripts/lint-md-file.mjs` → `npx -y markdownlint-cli2@0.24.2 --no-globs …`, sem dependência nova — DT-001/S4). Coberto por `tests/unit/lint-md-file.test.ts` (4 casos, herméticos: sem args, caminho inexistente, mistura válido+inexistente, só flags); o caminho feliz e a propagação de issues (exit 1) seguem provados pela verificação do PR. Aviso explícito do contrato em [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc) e na spec §8 ([`docs/specs/pipeline-conteudo.md`](docs/specs/pipeline-conteudo.md)).
- **`npm run lint:md:file` fecha o verde falso em alvos ignorados, não-`.md` e diretórios (`t_ca8ca853`, achado S14 do parecer `markdownlint-site`):** o guard `scripts/lint-md-file.mjs` validava apenas a **existência** do caminho, então um alvo `.md` existente porém listado em `ignores` (ex.: `AGENTS.md`, `docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`, `src/content/**`) ainda saía `Linting: 0 files` · exit 0, e o CLI tratava alvo não-`.md` (ex.: `package.json`) ou diretório (ex.: `scripts`, com `.mjs`/`.sh` lintados como Markdown) como se fosse Markdown. O guard agora falha (exit 2) também quando o alvo é diretório, não é `.md`, ou quando o CLI reporta `Linting: 0 files` depois de delegar (saída capturada via `spawnSync`/`stdio: pipe` e repassada intacta). Cobertura ampliada em [`tests/unit/lint-md-file.test.ts`](tests/unit/lint-md-file.test.ts) (9 casos: pré-validação hermética + delegação real — alvo ignorado ⇒ exit 2, arquivo limpo ⇒ exit 0, defeito MD022 ⇒ exit 1). Contrato atualizado em [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc) e na spec §8.
- **`npm run lint:md:file` fecha o verde falso em alvo ignorado numa chamada MISTA (`t_86ecfbfa`, achado S17 do parecer `markdownlint-site`):** o guard `scripts/lint-md-file.mjs` detectava o alvo ignorado só pelo `Linting: 0 files` — o caso em que NENHUM alvo sobrevive. Numa chamada mista — `node scripts/lint-md-file.mjs AGENTS.md README.md` — o `AGENTS.md` (listado em `ignores`) era descartado em silêncio e o CLI reportava `Linting: 1 file` · exit 0, medindo "0 issues" de **1 de 2** alvos. O guard agora extrai o contador `Linting: <n> file(s)` (`lintedFileCount`) e falha (exit 2) quando ele fica ABAIXO do nº de alvos `.md` ÚNICOS informados (o CLI deduplica entradas repetidas). Cobertura ampliada em [`tests/unit/lint-md-file.test.ts`](tests/unit/lint-md-file.test.ts) (3 casos novos: misto ignorado+limpo ⇒ exit 2; dois limpos ⇒ exit 0; alvo repetido não dispara falso positivo). Contrato atualizado em [`.markdownlint-cli2.jsonc`](.markdownlint-cli2.jsonc) e na spec §8.
- **GATE 2: a isenção content-only passa a usar o classificador do ref alvo (`#107`, rodada 2 do parecer).** `scripts/check-gate2-review.mjs` importava `isContentPath` de `./ci/classify-scope.mjs` — o módulo da **árvore do PR** (o workflow roda o script do *merge ref*), então um PR que trocasse `isContentPath` por `return true` ficava "isento — content-only" mesmo tocando `.github/**` e `scripts/**`, contra a spec §5 S. O check agora lê o classificador de `TARGET_REF:scripts/ci/classify-scope.mjs` (`git show origin/main:…`, mesma fonte da allowlist) e o importa por `data:` URL; se o arquivo não existir no ref alvo (ou não exportar `isContentPath`), a isenção **não** é concedida (fail-safe: exige parecer). Defesa em profundidade: caminho em `scripts/**` ou `.github/**` veta a isenção. Testes C11 (classificador forjado ⇒ exit 1) e C12 (ref alvo sem classificador ⇒ exit 1) em [`tests/unit/gate2-content-exempt.test.ts`](tests/unit/gate2-content-exempt.test.ts); documentação anti-forja em [`docs/runbooks/gate2-review-check.md`](docs/runbooks/gate2-review-check.md).

### Security

<!-- Correções de vulnerabilidade / endurecimento. -->
- **GATE 2 `pull_request_target` — Actions event policy obrigatória (repo público, vigência 02/12/2026; `#113`, card `t_56f9aaeb`):** a migração do gatilho do `GATE 2 — parecer @sec` para `pull_request_target` **não opera** em repositório público sem uma **Actions event policy** que permita o evento — desde **02/12/2026** o GitHub **bloqueia `pull_request_target` por padrão em repositórios públicos** (Free/Team/Enterprise Cloud), salvo policy aplicável. Sem ela, cada run de `pull_request_target` morre em **`startup_failure` antes de qualquer job** (annotation *"GitHub restricts `pull_request_target` on public repositories by default. To allow the event trigger, configure an Actions policy."*), o contexto obrigatório `GATE 2 — parecer @sec` **não é publicado** e **todo PR fica `BLOCKED`** — o único caminho de merge volta a ser o bypass `OrganizationAdmin` do ruleset `protege-main`, que ignora o ruleset inteiro. A policy aplicável (enforcement **Active**, condição `workflow_path` = `.github/workflows/gate2-review.yml`, regra `restrict_action_events` com `allowed_events: ["pull_request_target"]`) é **pré-requisito operacional** do gatilho e **não entra em diff** (é *setting*: `POST /repos/estudemarxismo/site/actions/policies`, `gh api` com permissão de **Administration** no repo). Documentado em [`docs/runbooks/gate2-review-check.md`](docs/runbooks/gate2-review-check.md) (§Gatilho `pull_request_target`, §Limites conhecidos). O aceite do run `pull_request_target` **executando** (não `startup_failure`) é o card `t_2b76109d`.
- **GATE 2 à prova de forja do PRÓPRIO workflow — o gatilho vira `pull_request_target` (`#113`, card `t_9c23e7de`):** o anti-forja do `#114` protegeu o **código** do gate (roda `scripts/` do ref base), mas o **arquivo de workflow** ainda era o do merge ref do PR: em `pull_request` o GitHub executa a definição **trazida pelo PR**, então bastava editar `.github/workflows/gate2-review.yml` (trocar o `run:` do gate por `echo ok`) para o check obrigatório `GATE 2 — parecer @sec` ficar **verde sem parecer**. Em `pull_request_target` o GitHub executa **sempre a definição do branch padrão** (a `main`) — o workflow, e qualquer `actions/checkout` sem `ref`, vêm do branch padrão do repositório base, nunca do PR — então a edição trazida pelo PR é ignorada. O job observa os cuidados do evento: checkout **explícito** do branch padrão (`ref: github.event.repository.default_branch`, `fetch-depth: 0`, `persist-credentials: false` — e sem nenhuma expressão `github.event.pull_request.*` no `ref:`, o que deixaria a regra Semgrep `pull-request-target-code-checkout` vermelha), head do PR materializado **apenas como objeto git** (`refs/pull/<N>/head`, vale para PRs de fork; validado contra o `head.sha` do evento, *fail-closed*), valores do evento só por `env:` (com `PR_NUMBER`/base ref validados), token de **leitura** e nenhum `run`/checkout de código do PR. Evidência: **ao vivo** o PR de prova `#123` (passo forjado, `pull_request`) ficou **verde sem parecer** (vulnerabilidade reproduzida) e o `#122` mostrou que um `pull_request_target` fora do branch padrão nem roda; **dry-run local** executando os passos da definição do branch padrão contra o mesmo head forjado saiu `exit 1` (`❌ Sem parecer APROVADO`). Invariante novo em `tests/unit/infra-config.test.ts`; runbook `docs/runbooks/gate2-review-check.md` (§Anti-forja, §Gatilho `pull_request_target`, §Validação, §Limites conhecidos). A mesma migração falta em `estudemarxismo/cms` e `estudemarxismo/schemas` (follow-up).
- **GATE 2 à prova de forja — executa o check do ref base, nunca da árvore do PR (`#113`):** o job `GATE 2 — parecer @sec` fazia checkout do **merge ref** e rodava `node scripts/check-gate2-review.mjs` — o **próprio código do PR**. Um colaborador com push podia substituir o script por `process.exit(0)` e ver o check **obrigatório** verde (o contexto está em `required_status_checks` do ruleset `protege-main`), sem parecer `APROVADO`. O passo passa a materializar `scripts/` do ref base confiável (`GATE2_TARGET_REF` = `origin/main`) num diretório temporário (`git archive`, preservando `scripts/ci/` para os imports relativos) e a rodar o gate de lá — mesmo padrão anti-forja dos jobs `scope` de `ci.yml`/`security.yml`/`preview.yml`, *fail-closed* se o ref não tiver o arquivo. Dry-run: PR com o script adulterado **antes** saía `0` sem saída (gate contornado); **depois** sai `1` (`Sem parecer APROVADO`); controle docs-only segue isento. Invariante em `tests/unit/infra-config.test.ts`; runbook `docs/runbooks/gate2-review-check.md` (§Anti-forja, §Limites conhecidos). A mesma classe aflige `estudemarxismo/cms` e `estudemarxismo/schemas` (follow-up `#113`).
- **GATE 2: o check deixa de cair para o disco (cwd) quando o `git show` do ref alvo falha (`#124`, card `t_1f386a0d`):** `readDoc`/`loadAllowlist` de [`scripts/check-gate2-review.mjs`](scripts/check-gate2-review.mjs) liam o **cwd** (árvore do PR no CI) se `git show <ref alvo>:<path>` falhasse — era o único caminho restante que consultava a árvore do PR, contradizendo o runbook. Removido o fallback: a lista vem de `git ls-tree <ref alvo> docs/reviews` e o conteúdo **exclusivamente** de `git show <ref alvo>:<path>`; um `git show` que falhe devolve `null` e o candidato é descartado (a allowlist ausente no ref alvo cai na *default*). Regressão E-D3 em [`tests/unit/gate2-self-review-forge.test.ts`](tests/unit/gate2-self-review-forge.test.ts): um PR que reescreve no próprio diff um parecer `REPROVADO → APROVADO` passa a sair `1` (o script anterior saía `0`).
- **GATE 2 à prova de auto-parecer — o parecer é lido só do ref base, nunca do diff do PR (`#113`):** o check aceitava um `docs/reviews/*-review.md` presente no **diff do próprio PR** e o lia da árvore do PR (`listReviewDocs().inPr` + `readDoc(path, preferHead)` lendo `HEAD_SHA:<path>`). Um colaborador com push deixava o check obrigatório `GATE 2 — parecer @sec` verde **sem revisão independente**, bastando incluir um parecer forjado (`verdict: APROVADO`, `pr: #N`, `head:` de um commit anterior do PR — o drift docs-only é permitido pela regra de ancestralidade). O parecer passa a ser procurado **exclusivamente no ref alvo** (`GATE2_TARGET_REF`, ex.: `origin/main`): a lista vem de `git ls-tree <ref alvo> docs/reviews` e o conteúdo de `git show <ref alvo>:<path>`; a árvore do PR nunca é consultada. Dry-run (E-D): PR com parecer forjado no diff saía `0` (`✅ Parecer APROVADO localizado — docs/reviews/self-forge-review.md`) e passa a sair `1` (`❌ Sem parecer APROVADO`). Regressão em `tests/unit/gate2-self-review-forge.test.ts`; runbook `docs/runbooks/gate2-review-check.md` (§O que o check verifica). A mesma classe aflige `estudemarxismo/cms` e `estudemarxismo/schemas` (card `t_3625ab93`).
- **Dependências transitivas `css-what` 7.0.0 → 8.1.0 e `postcss-selector-parser` 6.0.10 → 6.1.6 (`#100`):** dois `overrides` no [`package.json`](package.json) — `css-what: "8.1.0"` (cobre `astro@7.4.14 → svgo@4.1.0 → css-what@^7.0.0` e `svgo → css-select@6.0.0 → css-what@^7.0.0`) e `@tailwindcss/typography → postcss-selector-parser: "6.1.6"` (o plugin fixa `6.0.10` exato; o `^7.1.0` do `eslint-plugin-astro` continua em `7.2.1` aninhado, fora do override) — fecham 5 alertas medium do Dependabot: **CVE-2026-104844** (`GHSA-rj75-hqrm-r3gf`) e **CVE-2026-144684** (`GHSA-67xj-gfww-g738`), complexidade quadrática no parsing de seletores em `postcss-selector-parser`, e **CVE-2026-141401** (`GHSA-4x64-245j-54h4`), **CVE-2026-141400** (`GHSA-2xp8-p559-r942`) e **CVE-2026-141399** (`GHSA-9j36-46c5-8qff`) em `css-what` (delimitadores CSS reemitidos; estouro de pilha em seletores e AST aninhados). `svgo@4.1.0` e `@tailwindcss/typography@0.5.20` são as últimas versões publicadas e aprisionam os ranges; `css-what@8.1.0` passou a ser ESM-only (`require` pelo `require(esm)` do Node ≥ 20.19/22.12; engines do repo `^24.11.0 || ^26.0.0`) com a mesma API (`parse`/`isTraversal`/`stringify`/enums). Prova diferencial: `svgo.optimize` (default, `multipass`, `removeDeprecatedAttrs`, `inlineStyles`) com `css-what@7.0.0` (base) × `8.1.0` (head) deu saída **byte-idêntica** nos 6 SVGs do repo + 4 sintéticos (40 casos). `package-lock.json` muda só na subárvore (`css-what` 8.1.0, `postcss-selector-parser` 6.1.6, sai o `cssesc@3.0.0` que o 6.1.6 não usa). Gates: lint 0 · check 181/0/0/0 · test 44 arquivos/325 passed/2 skipped · build ok · `npm audit` 0 vulnerabilidades.
- **Dependência transitiva `domutils` 3.2.2 → 4.1.2 (`#95`):** `overrides.domutils: "4.1.2"` no [`package.json`](package.json) força a linha corrigida sob `astro@7.4.14 → svgo@4.1.0 → css-select@6.0.0 → domutils@^3.2.2` e fecha **CVE-2026-145164** (exaustão de memória) e **CVE-2026-145165** (algoritmo ineficiente em `remove…`), ambos com `FixedVersion: 4.1.0` — o job `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` estava vermelho na `main` desde 24/12/2026 (run `51631008401`, head `8843e36`). Não há versão de `svgo`/`css-select` que aceite `domutils` 4.x (`svgo@4.1.0` é a última e exige `css-select@^6.0.0`); o único consumidor de `css-select` na árvore é o `svgo`, que sempre passa o próprio adapter (`lib/xast.js`), e a saída de `svgo.optimize` fica idêntica à da base (8 SVGs × 2 modos). `package-lock.json` muda só na subárvore `domutils` (`dom-serializer` 3.2.0, `domhandler` 6.0.1, `domelementtype` 3.0.0). Gates: lint 0 · check 181/0/0/0 · test 44 arquivos/325 passed/2 skipped · build ok · Trivy fs 0 CRITICAL/HIGH.

---

## [0.6.0] - 2026-12-21

### Added

- **Marcos automáticos na Linha do Tempo via frontmatter (`#28`, `v0.6.0`):** texto publicado (`status: publicado`, `idioma: pt-br`) com `destacar_na_timeline: true` passa a gerar um marco derivado na trilha **Marcos Teóricos** da Linha do Tempo — `slug` = `id` do texto, ano do texto, `track: 'teorico'`, CTA fixo `Ler obra completa` → `/estudo/<slug>/` e curadoria opcional em `timeline_meta` (`titulo_curto`, `local_publicacao`, `conceito_destaque`, `impacto`, `explorador_isotype`; allowlist estrita de 5 campos), sobre o contrato `@estudemarxismo/shared` **1.5.0** (pin exato). O agregador puro `src/lib/timeline-milestones.ts` absorve o mapeamento que vivia inline em `src/pages/linha-do-tempo/index.astro` (extração sem mudança de saída) e aplica **dedupe: o marco explícito vence** quando o texto já é citado em `relacionados` (ex.: `manifesto-do-partido-comunista` ∈ `1848-manifesto-comunista.json` não gera card novo). O derivado é projeção de build: não vira nó nem aresta do Grafo de Conhecimento, e `textoSchema` raiz segue *strip* (o publish do CMS continua descartando `copyrightReviewed*`). Piloto (D1): `a-guerra-civil-na-franca` (1871, com `timeline_meta`) e `manifesto-do-partido-comunista` (dedupe) ⇒ contador `13 marcos · 8 teóricos · 5 históricos`. Testes: `tests/unit/timeline-milestones.test.ts` (novo: mapeamento R5, filtros R2, dedupe B3/B4, CTA R6, isotype R7, sort R10), `tests/unit/content-schemas.test.ts` (schema 1.5.0, B1/B5–B7, strip de `copyrightReviewed*`), `tests/unit/content-repository-integrity.test.ts` (R8 com o piloto) e `tests/e2e/timeline.spec.ts` (derivado selecionável com hash/CTA/`timeline_meta`, dedupe, par dialético 1871, axe nos 3 temas, mobile 375 sem overflow). (`1a0e692`)

### Security

- **Allowlist de esquema nos links da estrutura (`t_7ff1b86c`, `v0.5.1` consolidado na `0.6.0`, 20/12/2026):** `SiteHeader`, `SiteFooter` e o FAQ renderizam os destinos de `src/data/{navigation,footer,faq}.ts` **crus** em `<a href={…}>`, então uma edição manual do módulo (ou uma regressão no serializador do CMS) voltava a publicar `javascript:`/`data:` no portal — o CMS já recusa esses valores na borda e no publish (`estudemarxismo/cms` PR #103), mas o módulo é arquivo versionado. O portal passa a espelhar a política em `src/lib/site-routes.ts` (`classifyHref`/`isAllowedHref`/`HREF_POLICY_MESSAGE`: `https://`, `http://`, `mailto:`, `tel:`, `/…`, `#…`; recusa `//host` protocol-relative e o bypass por TAB/CR/LF, que o parser de URL do browser descarta) e o novo gate `tests/unit/href-allowlist.test.ts` varre `NAV_ITEMS`, `START_CTA`, `FOOTER_GROUPS` e `FAQ_GROUPS` no `npm test` — a falha nomeia o item e o destino, então um dado ruim não chega ao deploy. Links externos da estrutura recebem `rel="noopener noreferrer"` automaticamente (`externalLinkRel`, travado por `tests/unit/structure-link-rel.test.ts`, que mocka os dados porque hoje todos os destinos são internos). (`123ce48`)

---

## [0.5.0] - 2026-12-19

### Added

- **FAQ e metadados de categoria estruturados (`#14`, Fase 3.3):** o FAQ (`/estudantes/faq/`) e os metadados das categorias do Atlas deixam de ficar hard-coded e passam a consumir módulos de dados **tipados e determinísticos** — `src/data/faq.ts` (`FAQ_GROUPS`) e `src/data/category-meta.ts` (`CATEGORY_META_DATA`) — o mesmo formato que os editores de FAQ e Categorias do CMS geram na publicação via PR. `src/lib/catalog.ts` passa a derivar `CATEGORY_META` (mapa por slug) de `CATEGORY_META_DATA`, preservando o contrato consumido por páginas e ilhas. Testes: `tests/unit/faq-data.test.ts` (integridade dos grupos/perguntas e validação dos links contra o registro de rotas) e `tests/unit/category-meta-data.test.ts` (cobertura exata de `CATEGORIAS_PRINCIPAIS`, unicidade de slug/número e domínio dos tokens). (`4364aee`)

### Changed

- **Proveniência declarada no acervo (`estudemarxismo/cms#52`):** `fonte_origem` passa a ser explícito em 70 arquivos do acervo — 10 `mia`, 59 `autoral`, 1 `outro` — em vez de inferido por heurística, acompanhado do script de backfill idempotente que gera a marcação. (`6aeda57`, `9b06dd5`)
- chore(deps): `@estudemarxismo/shared` 1.1.0 → 1.2.0 (`0b14b8c`) e 1.2.0 → 1.3.0 (`43f844c`).

---

## [0.4.0] - 2026-12-19

### Added

- **Rodapé estruturado em `src/data/footer.ts` (`#13`, Fase 3.2):** o `SiteFooter` deixa de ter as colunas de links e os textos hard-coded e passa a consumir um módulo de dados **tipado e determinístico** (`FOOTER_GROUPS`, `FOOTER_TEXTS`, `FOOTER_LICENSE_LINKS`) — o mesmo formato que o editor de Rodapé do CMS gera na publicação via PR. Layout e links ficam **idênticos** (mesmo HTML, incluindo os **espaços explícitos** `{' '}` entre texto e links e o `whitespace-nowrap` da versão, correções da v0.2.1), e o botão de instalação do PWA passa a acompanhar o **último** grupo (antes dependia do título "Projeto"). O registro de rotas ganha `/rss.xml` (feed público, sem barra final) e o helper `isExternalHref`. Testes: `tests/unit/footer-data.test.ts` (integridade dos links + paridade do HTML) somado ao gate existente `tests/unit/footer-spacing.test.ts`. (`d90acba`)

---

## [0.3.0] - 2026-12-19

### Added

- **Cabeçalho — submenus + registro canônico de rotas internas (`#12`, Fase 3.1):** o `NavItem` de `src/data/navigation.ts` ganha `children` opcional (submenus) e o `SiteHeader` renderiza o submenu em **dropdown** acessível no desktop (`<details>`/`<summary>` com `aria-current` nos filhos) e **lista aninhada** no menu mobile — itens sem submenu seguem **idênticos** (sem regressão visual). Novo `src/lib/site-routes.ts` centraliza o **registro de rotas internas** (estáticas + prefixos dinâmicos `/estudo/`, `/analises/`, `/trilhas/`) com `isInternalRoute`/`isValidInternalRoute`; o CMS (#12) mantém um **espelho** deste registro para validar no editor e o PR do site trava a integridade em `tests/unit/navigation-links.test.ts` (todo `href` do cabeçalho e o CTA apontam para rotas reais). (`d04109c`)

### Changed

- **Política de versionamento a cada commit (Semver):** todo commit de mudança passa a bumpar a versão no **mesmo commit** da alteração — `feat`→**minor**, `fix`/`perf`/`refactor`→**patch**, breaking→**major** (em `0.x`, **minor**), `docs`/`chore`/`ci`/`test`/`style` **sem bump**. Mecânica: `npm version <tipo> --no-git-tag-version` + lockfile, no commit da mudança (ver [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md) §11). (`4154433`, `90e2ac7`)

### Docs

- **Guias operacionais atualizados:** webhook pós-merge, modo manutenção, backups, conflitos `409` do publish, identidade Cinza-Papel e versionamento semver, no mesmo lote. (`eefb2d8`)

---

## [0.2.2] - 2026-12-18

### Fixed

- **Rodapé — barra inferior em 3 colunas de largura igual (18/12/2026):** no breakpoint `lg` a barra inferior deixa de usar `flex`/`justify-between` (que deixava os dois primeiros blocos "colados", sem gutter uniforme) e passa a `grid` de **3 colunas de largura igual** com `gap-8` uniforme; o bloco da versão (`v<semver> · <sha> · <data>`) alinha-se à direita da própria coluna (`justify-self-end` + `text-right`). No mobile mantém-se o empilhamento (`flex-col` + `gap-2`). Regressão travada por `tests/unit/footer-spacing.test.ts`. (`4a68eb7`)

---

## [0.2.1] - 2026-12-18

### Fixed

- **Rodapé — espaços comidos pelo `compressHTML` + versão quebrando linha (18/12/2026):** o `compressHTML` do build colapsava a quebra de linha do template e **sumia** com os espaços entre o texto e os `<a>` inline, produzindo `do<a…>Marxists Internet Archive</a>` e `licença<a…>CC BY-SA 4.0</a>` (grudados). Os espaços passam a ser **explícitos** no template (`{' '}` em `src/components/SiteFooter.astro`), independentes do whitespace de quebra de linha. A versão do rodapé (`v<semver> · <sha> · <data>`) não quebra mais linha (`whitespace-nowrap`). Regressão travada por `tests/unit/footer-spacing.test.ts` (Container API com `compressHTML: true`) e pelas asserções de texto em `tests/e2e/home.spec.ts`. (`1ddf866`)

---

## [0.2.0] - 2026-12-18

> **Marco 0.2.0** — consolida a **identidade Cinza-Papel** (títulos Archivo 900, tema padrão papel),
> o **gate da `/manutencao`** e a revisão do **Service Worker**. A versão do produto é bumpada
> **manualmente** para o marco `0.2.0`, em `package.json` (semver — ver
> [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md) §11; **desde 18/12/2026**
> o bump é **a cada commit**); o rodapé expõe
> `v0.2.0 · <sha> · <data>`, e o **SHA** identifica cada deploy.

### Added

<!-- Novas funcionalidades. -->
- **Gate de manutenção do portal — `/manutencao` volta à raiz quando o site está no ar:** a página `/manutencao` deixa de ser um beco sem saída e **redireciona para `/`** quando a manutenção está **desligada**, consultando o endpoint público `GET /api/maintenance/state` do CMS em **fail-open** (sem resposta, permanece na página). A CSP `connect-src` passa a incluir o host canônico `central.estudemarxismo.com.br` (`7a04196`).
- **Busca Pagefind — filtros de período (ano) e tempo de leitura (`#39`, Fase 5.5):** artigos de `/estudo/` e `/analises/` passam a emitir `data-pagefind-filter` para `year` (ano de publicação) e `reading-time` (faixa `≤5` / `5-10` / `>10` min, derivada de `tempo_leitura_min` via `readingTimeBucket` em `src/lib/reading.ts`). A `SearchModal` ganhou os controles **Período** e **Tempo de leitura**, combináveis com os eixos existentes (Tipo · Categoria · Nível · Autor) e acessíveis (labels associados, teclado); o índice de fallback (`/api/search-fallback.json`) carrega `tempoMin` e o fallback aplica os dois novos filtros.
- **PWA — cache de áudio (`/audio/*`) no Service Worker (`#43`, Fase 5.9):** o `public/sw.js` (clássico, sem dependência nova) passa a interceptar `/audio/*` com **cache-first** e **orçamento explícito**: no máximo **10 arquivos / 50 MB** (`AUDIO_MAX_ENTRIES` / `AUDIO_MAX_BYTES`), com descarte **LRU** (índice em `AUDIO_INDEX_KEY`) e suporte a **`Range`** — o download de preenchimento é sempre completo (sem `Range`) e requisições parciais recebem **`206 Partial Content`** fatiado do corpo (`Content-Range`/`Accept-Ranges`, `416` para intervalos inválidos, `503` gracioso sem rede e sem cache). `public/_headers` adiciona `/audio/* → Cache-Control: public, max-age=604800`. Novos testes: unitário de SW em `tests/unit/service-worker-audio.test.ts` (eval do `sw.js` com globais simulados — parse de `Range`, LRU e `handleAudioRequest`) e E2E offline em `tests/e2e/pwa-audio-offline.spec.ts` (`context.setOffline(true)` após carga de um fixture MP3 pequeno).

### Changed

<!-- Mudanças em funcionalidades existentes. -->
- **Identidade visual Cinza-Papel + títulos Archivo 900 (decisão do dono 17/12):** fundo em **Cinza-Papel `#f2f2f0`** e títulos em **Archivo 900** substituem a paleta/typografia anteriores (`4b5283e`).
- **Tema padrão = Papel (decisão do dono 17/12):** o site abre no tema **Papel** e **ignora `prefers-color-scheme`** até o leitor escolher um tema explicitamente (a escolha salva em `localStorage` prevalece); antes o tema seguia o SO (`e25b356`).
- **MP3 opcional — aviso gracioso no player de áudio (`#43`, Fase 5.9):** quando um `audio_url` aponta para um arquivo ausente/indisponível, o `AudioReaderPlayer` exibe um aviso acessível (`audio-recorded-error`) sugerindo a **Voz do navegador**, em vez de deixar o player quebrado — o produto segue funcional com e sem áudio no build. O fixture de áudio dos testes vive em `tests/fixtures/public/audio/` e só é servido pelo harness (`scripts/serve-dist.mjs` ganhou overlay de fixtures + MIME de áudio + `Range`), nunca indo ao `dist/` de produção.

- **Glossário com fonte única + poda dos bundles de UI do Pagefind (`#42`, Fase 5.8):** `src/components/Termo.astro` passa a resolver verbetes **somente** pela content collection `glossario` (removido o fallback `src/data/glossary.ts`); os `<Termo id="…">` do conteúdo editorial já resolvem integralmente na collection — comportamento idêntico ao anterior, sem mudança de slug ou link. O teste `tests/unit/content-repository-integrity.test.ts` ganhou travas de consolidação (os 7 IDs migrados existem na collection e `src/data/glossary.ts` não existe mais). Sobre a auditoria *pagefind component-ui*: a busca é **custom** (`SearchModal` + `src/lib/search.ts`, que consome só a API de baixo nível `pagefind.js`), mas o CLI do Pagefind v1.6.0 emite **incondicionalmente** os bundles de UI prontos em `dist/pagefind/` (`pagefind-component-ui.js`/`.css`, `pagefind-ui.js`/`.css`, `pagefind-modular-ui.js`/`.css`), sem que **nada no pipeline** os referencie. Como são comprovadamente mortos (`pagefind.js` não os cita e nenhum HTML gerado faz `<link>`/`<script>` para eles), um passo pós-build `scripts/prune-pagefind-ui.mjs` os remove (~388 KB por build), com allowlist explícita e tolerante a ausência.
- **CI de performance — Lighthouse mobile *throttled* + assertions de TBT (`#40`, Fase 5.6):** o step de Lighthouse CI passa a rodar com **`formFactor: mobile`** + **`throttlingMethod: simulate`** (CPU 4× e rede *slow-4G*), `numberOfRuns: 3` por URL (mediana) sobre a home, um artigo de `/estudo/`, `/analises/` e `/glossario/`. As assertions foram re-escritas em **`assertMatrix`** (uma faixa por URL) e mantêm **LCP** e **CLS**, adicionando **TBT**. Os thresholds foram calibrados sobre o **baseline mobile real medido** (margem ~10–20%) — são um **piso de regressão**, ainda acima dos budgets do PRD (LCP < 2,0 s), cujo fechamento é o escopo da `#47` (Fase 6). O INP ainda não é métrica assertável no Lighthouse `12.6.1` (`@lhci/cli@0.15.x`); TBT é usado como proxy e o INP fica como lab futuro. Thresholds e execução local documentados em `docs/DEPLOY.md` §6.
- **Busca Pagefind — chaves de filtro e estratégia multilíngue (`#39`, Fase 5.5):** as novas chaves de filtro usam nomes **estáveis em inglês** (`year`, `reading-time`) com **rótulos PT-BR na UI** (valores já neutros em idioma). A estratégia de índice por idioma (ES/EN) foi documentada na §5.3 de `docs/PRD_PRODUTO.md` — *auto-split* do Pagefind por `<html lang>` como opção recomendada; **não** implementada nesta fase (sem mudança de comportamento em PT-BR).
- **Paridade de schemas site ↔ CMS (`#37`, Fase 5.3):** `authorRefSchema.nome` passa a aplicar `.trim()` também no site. O schema é reexportado de `@estudemarxismo/shared@1.0.1` (`src/lib/content-schemas.ts`), que já reconciliava o lado mais estrito; uma **trava de paridade no CI** (`tests/unit/author-ref-parity.test.ts` + golden cases em `tests/unit/fixtures/author-ref-parity.cases.json`) garante que site e CMS não voltem a divergir.
- Notas de release passam a ser geradas dos **commits reais** (`Conventional Commits`, agrupados por tipo) via `--notes-file`, substituindo `--generate-notes` (que dependia de PRs mergeados e saía vazio neste repositório de commits diretos) (`scripts/gen-release-notes.sh`).
- **Separação build × cliente do zod (`#38`, Fase 5.4):** a camada de apresentação consumida pelo cliente (rótulos/metadados e validações de storage) foi extraída para módulos livres de zod — `src/lib/catalog.ts` e `src/lib/study-guards.ts`. `src/lib/content-schemas.ts` passa a ser **apenas de build** (frontmatter Astro, `content.config.ts`, endpoints e testes), único ponto que reexporta os schemas zod de `@estudemarxismo/shared`. As ilhas (`client:*`) importam **apenas tipos** (apagados em build) de `content-schemas`. A política de instância única de `zod` (§4.1) permanece intacta (`npm ls zod` → 1 versão). Paridade travada por `tests/unit/catalog-parity.test.ts` e `tests/unit/study-guards.test.ts`.

### Performance

<!-- Ganhos de desempenho (bundle, tempo de build, runtime). -->
- **`#38` — zod removido do bundle do cliente (−90 KB):** as ilhas de grafo/timeline/trilhas/leitura deixaram de carregar o chunk de schemas zod (`schemas.*.js`, ~90 KB / ~25 KB gzip). Total de JS do cliente: **819,6 KB → 726,0 KB** (raw, −93,6 KB / −11,4%) e **261,4 KB → 235,0 KB** (gzip, −26,4 KB / −10,1%); um chunk inteiro de 89,7 KB foi eliminado. Validações de runtime migraram para **guards TS puros** e os rótulos para um catálogo client-safe.

### Fixed

<!-- Correções de bugs. -->
- **Service Worker network-only em `/manutencao` (P0, 18/12/2026):** o SW passa a tratar `/manutencao` (e o estado do gate) em **network-only** com `no-store` e `CACHE_VERSION` `v3 → v4`. Antes o cache servia a página sem o gate e o *redirect* só funcionava após *hard reload*; agora o gate age sem recarregar (`6d420f1`).
- **Busca morta em produção — CSP bloqueava o WASM do Pagefind (`P0`, 17/12/2026):** o `script-src` da CSP em `public/_headers` passou a incluir **`'wasm-unsafe-eval'`**. O Pagefind 1.6 compila o índice de busca como **WebAssembly** (`WebAssembly.instantiate`), que a CSP trata como *eval*; sem essa palavra-chave o navegador barrava a compilação e a busca não carregava (`Failed to load the Pagefind WASM: CompileError: … violates CSP`). O restante da CSP foi **preservado sem afrouxamento** — em particular, **não** foi adicionado `'unsafe-eval'` (vetor de XSS, desnecessário para WASM). Regressão travada por novo caso em `tests/unit/infra-config.test.ts` (garante `'wasm-unsafe-eval'` presente e `'unsafe-eval'` ausente). Documentação: `docs/DEPLOY.md` §8.1 e `docs/GUIA_WEBMASTER.md` §6.1.

### Security

<!-- Correções de vulnerabilidade / endurecimento. -->

### Removed

<!-- Funcionalidades removidas ou descontinuadas. -->
- **Ilhas mortas de leitura (`#42`, Fase 5.8):** removidos `src/components/islands/GlossaryPopover.tsx` e `src/components/islands/FootnotePopover.tsx` — nenhuma página as montava com `client:*`; a funcionalidade de balão de glossário/nota é exercida exclusivamente por `ReadingPopovers.tsx` (delegação sobre o HTML estático emitido por `Termo.astro`/`NotaRef.astro`, montada `client:load` em `ReadingLayout.astro`), coberta por `tests/unit/popovers.test.tsx`. Removido também `src/components/islands/HealthBadge.tsx` (island de scaffolding usada só pelo antigo teste de fumaça `tests/unit/smoke.test.tsx`, igualmente removido). Zero referências remanescentes em `src/`, `tests/` e conteúdo editorial.
- **Glossário duplicado (`#42`, Fase 5.8):** removido o data file `src/data/glossary.ts` (7 verbetes) e o fallback `lookupGlossaryEntry()` de `Termo.astro`. As 7 entradas (`mercadoria`, `valor-de-uso`, `valor-de-troca`, `trabalho-abstrato`, `mais-valia`, `fetichismo`, `tempo-de-trabalho-socialmente-necessario`) já existiam na content collection `glossario` com `definicao_curta` **idêntica** ao `summary` do data file e dados mais ricos (corpo, categoria, relacionados) — 100% de sobreposição, **nenhuma perda de conteúdo**. O glossário passa a ter fonte única: a collection.

---

## Histórico

> Consolidação curada do histórico real do repositório (64 commits iniciais,
> 2026-12-12 → 2026-12-16). Todo item abaixo deriva de um commit rastreável.

### Fase 0 — Pesquisa, Governança & Documentação — 2026-12-12

Primeira semente do projeto: PRD, políticas de governança e direção de design.
(9 commits)

#### Added

- Documentação base v2.1 (identidade **Atlas Dialético**) e mockups conceituais (`f8210c7`).
- PRD oficial do produto, com matriz **MVP (v1) vs. v2** a partir da entrevista de negócio (`ab1f901`).
- Política de versões estáveis/LTS e ajuste da stack (TS 6, Motion 14, Node 26 LTS, Workers Static Assets) (`85664ed`).
- Política de testes obrigatórios e gate pré-commit (Vitest, Playwright, Husky) (`ef28d0f`).
- Arquitetura de trilhas por perfil e grafo de conhecimento estilo Obsidian (`82721ff`).
- Etapa obrigatória de Design UI em Figma/FigCraft (**Fase 1.5**) antes da UI em código (`ccf0908`).

#### Changed

- Registro da regra de sincronização obrigatória com o GitHub a cada commit (`76264ad`).

#### Security

- Política de privacidade LGPD/GDPR e progresso de estudo *local-first* (`34ee6a2`).

#### Removed

- *(nada)*

#### Fixed

- *(nada)*

---

### Fase 1.5 — Design UI em Figma / FigCraft (Pré-código) — 2026-12-12

Sistema visual completo, telas e sign-off antes de escrever a primeira linha de UI.
(7 commits)

#### Added

- Design System no FigCraft: 54 variáveis, Text Styles e biblioteca ISOTYPE (`cdbb1e5`).
- 6 telas Desktop 1440px (Home, Leitura, Foco, Trilhas, Grafo, Timeline/ISOTYPE/Busca) (`ac90135`).
- Telas institucionais (`/sobre`, `/apoie`, `/privacidade`, `/estudantes/faq`) na página Desktop (`5277758`).
- Telas Mobile 375px, Tablet 768px e card de Handoff/Sign-Off (`9692768`).
- Handoff oficial, lições aprendidas e **Sign-Off** da Fase 1.5 (`9e0ba6e`).

#### Changed

- Eliminação do branco puro (`#ffffff`) nos tokens, docs e FigCraft (v2.2.1) (`740d2dd`).
- Rótulo de navegação `Atlas` → `Início` nas telas Desktop (`4f9d700`).

---

### Fase 1 — Fundação Técnica & Design System — 2026-12-12 → 2026-12-13

Scaffold da stack, design system em código, CI/CD e encerramento da fase.
(7 commits)

#### Added

- Scaffold **Astro 7.4 LTS**, Tailwind 4.3, React 19.3, Motion 14, ESLint 10, Vitest, Playwright e Husky (`9f08177`).
- Fontes OFL `woff2` *self-hosted*, tokens v2.2.1 (3 temas + 6 categorias), `prose.css`, anti-FOUC e testes (`0668fc4`).
- Cloudflare Workers Static Assets, `_headers`, `/manutencao`, `/404`, GitHub Actions CI (*SHA-pinned*) e Dependabot (`147d9a8`).
- Handoff oficial, lições aprendidas e encerramento da Fase 1 (`5f76b50`).

#### Changed

- Troca do termo editorial `prancha` por `acervo` na página 404 e teste E2E (`4182276`).
- Checagem TCP da porta 4321 em `127.0.0.1` no `webServer` do Playwright (`a300c47`).

#### Fixed

- Remoção de *preloads* redundantes que geravam *warning* no console e aplicação de Fraunces/Source Serif 4 na Home (`faf0f01`).

---

### Fase 2 — Experiência Atlas Dialético (Core Visual & Leitura) — 2026-12-13

Marca, Home em acordeão espacial, folha de leitura longa e ferramentas de leitura.
(15 commits)

#### Added

- Favicon SVG editorial adaptável ao tema + teste unitário (`4600179`).
- Kit de marca SVG oficial (2B horizontal, 3A empilhada, símbolo) e componente `BrandLogo` (`18ee1c3`).
- Home: header global, acordeão espacial de 6 seções, mini-cadeia conceitual e faixa de trilhas (`9f25f0c`).
- Leitura longa: régua cronológica, minimapa, ABNT, *tooltips* e notas (`2a5a104`).
- Leitura: **modo foco**, **lanterna** (`L`), controle tipográfico, temas sincronizados e ocultação da barra (`956b8e5`).
- Glossário crítico *inline* (`?`), notas de rodapé em popup (`@floating-ui/react`) e *bottom sheet* mobile (`4f2a6e2`).
- Diagramas **ISOTYPE** interativos/tela cheia, `VideoCard` *click-to-load*, recursos externos e impressão limpa (`44b96f1`).
- *View transitions* sem *flash* (`html.sepia`), barra mobile, menu *auto-close* e matriz responsiva (`96e853c`).
- Opção A (encaixe E+M rotacionado 90°) aplicada ao `favicon.svg` (`8b51869`).

#### Changed

- Refinamentos da Home: footer, fechar seção, *hover*, memória da última seção e *chips* coloridos no mobile (`098dc4b`).
- Handoff de encerramento da Fase 2 (lições aprendidas e próximos passos) (`e1c770f`).

#### Fixed

- Unificação da fonte IBM Plex Sans entre `ESTUDE` e `MARXISMO` na logo empilhada (`17e6a38`).
- Igualação do peso **700 (bold)** em `ESTUDE` e `MARXISMO` na logo empilhada (`8bd38e3`).
- Atualização do `actions/checkout` (v7.0.1) para suporte **SHA-256** e `setup-node` (v7.2.0) (`af33409`).
- Registro da descoberta e correção do CI SHA-256 no handoff da Fase 2 (`c9c5d3e`).

---

### Fase 3 — Ferramentas de Estudo, Conteúdo Piloto & Busca — 2026-12-13 → 2026-12-14

Content Collections, busca, linha do tempo, progresso *local-first* e acervo piloto.
(10 commits)

#### Added

- *Content collections* Zod (`#10`), grafo/*backlinks*, índices multi-eixo e botão "voltar ao topo" (`0f0ef5e`).
- Busca *full-text* **Pagefind** (`⌘K`/`Ctrl+K`) com filtros (`#11`), *scroll* por setas e acordeão *SSR-safe* (`d7bfc51`).
- **Linha do Tempo Dialética** e Explorador ISOTYPE (`#12`) (`ba5dafb`).
- Progresso *local-first*, anotações offline, texto original e privacidade (`#13`) (`1fe2e33`).
- Acervo piloto, trilhas com *quiz*, glossário e páginas institucionais (`#14`) (`57958b2`).
- Trilhas interativas, diagnóstico e **mapa 3D do conhecimento** (`#21`) (`a255245`).
- Player de voz/áudio, **PWA offline** e **feed RSS** (`#23`) (`9028b07`).
- Mini-grafo dinâmico por categoria na Home, grade técnica sutil e ajustes de tema/seleção (`4ebe2ce`).

#### Changed

- Renomeação da "Linha do Tempo" para **Síntese Visual** e melhoria da interação direta no SVG (`#12`) (`d207608`).
- Handoff de encerramento da Fase 3 e atualização do README (`1be22a4`).

---

### Fase 4 — Acessibilidade, SEO, i18n & Lançamento Beta — 2026-12-14

Auditoria WCAG, SEO acadêmico, pipeline de deploy e entrada em **soft beta**.
(5 commits)

#### Added

- Auditoria **WCAG 2.2 AA**, privacidade LGPD/GDPR e **Lighthouse CI** (`#15`) (`a2400b8`).
- SEO: `sitemap`, `robots.txt`, **JSON-LD**, **Open Graph 1200×630** e estrutura **i18n** (`#16`) (`1cbb711`).
- Pipeline de deploy **Cloudflare Workers**, CSP + Web Analytics, `/apoie/` e checklist beta (`#17`) (`90ec2c3`).

#### Fixed

- Uso do `wrangler@4` direto com *secrets* Cloudflare (`#17`) (`b82133b`).
- Handoff de encerramento da Fase 4 e atualização do README (`d2dd3b1`).

---

### Fase 5 — Manutenção, Schemas Compartilhados & CI — 2026-12-14 → 2026-12-16

Pós-beta: guias operacionais, contratos de conteúdo compartilhados e endurecimento do CI.
(11 commits)

#### Added

- Guias de escritores/editores e webmaster em Markdown e PDF (`#30`, `#31`) (`a25fbc4`).
- **Soft Delete** (`arquivado`/`excluido`) e múltiplos autores (`autores[]`) nos schemas (`951fce2`).
- `docs/DEPLOY.md` e unificação do modelo de deploy em GitHub Actions, com `wrangler` pinado em `4.174.0` (`#47`) (`0868997`).
- Preview de PR via `wrangler versions upload`, com URL comentada automaticamente no PR (`#47`) (`2d4aa63`).

#### Changed

- Migração de referências do repositório para `estudemarxismo/site` (`7c4f950`).
- Restrição da regra de manutenção por *hostname* e inclusão de `/brand/` (`38377b4`).
- Renomeação da pasta `Docs/` → `docs/` e atualização de referências (`#44`) (`d7d9e30`).
- Consumo de `@estudemarxismo/shared@1.0.0` e emenda da POLITICA §4 com guard de zod único (`#45`) (`58d2d8c`).
- Autenticação do `npm ci` no **GitHub Packages** (`NODE_AUTH_TOKEN` + `packages:read`) no CI e no deploy (`#45`) (`fc24032`).
- *Bump* de `@estudemarxismo/shared` para `1.0.1` e alinhamento do teste de `normalizeContentSlug` multi-locale (`#58`) (`0c60d61`).

#### Security

- Guard de versão idêntica do `@estudemarxismo/shared` entre os consumidores no CI (`#63`) (`04a8684`).

---

<!--
  Convenções de manutenção:
  - Não reescreva entradas antigas; adicione novas linhas em [Unreleased].
  - Ordem das categorias: Added, Changed, Deprecated, Removed, Fixed, Security.
  - Escreva no imperativo/curto e, quando útil, cite a Issue (`#NN`).
-->
