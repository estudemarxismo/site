# GATE 2 técnico — check do parecer do `@sec`

O GATE 2 sempre teve duas metades: **procedural** (o PO autoriza o merge squash) e
**técnica** (o GitHub impõe PR + checks verdes). O `docs/reviews/<feature>-review.md`
do `@sec` é a prova do review independente, mas até 24/12/2026 era só procedimental:
o ruleset `protege-main` deste repositório tem
`required_approving_review_count: 0` e o GitHub nunca registrou um review formal
(`GET /pulls/<N>/reviews` vazio em todos os PRs do histórico). O incidente que expôs
isso foi no irmão `cms`: o PR `cms#180` foi mergeado em squash **antes** de o parecer
existir (card `t_01ce5ce8`); o parecer retroativo entrou depois (`#182` → `08cce36`).

Este check fecha a metade técnica: se um PR **não** é isento (docs-only ou
content-only) e **não** traz um parecer `APROVADO` cobrindo o seu head, o job
fica vermelho.

## O que o check verifica

Fonte: `scripts/check-gate2-review.mjs` (sem dependências, roda em ~1 s).

1. **Isenções** (não exige parecer):
   - PR em `draft`;
   - autor bot (`dependabot[bot]`, `renovate[bot]`, `github-actions[bot]`);
   - rótulo em `GATE2_EXEMPT_LABELS` (default `gate2-exempt,skip-gate2`);
   - **docs-only**: todos os arquivos do diff estão na allowlist
     `docs/release-paths.txt` (irmã do GATE 2 reduzido);
   - **content-only**: todos os arquivos do diff estão na **faixa de conteúdo**
     (ver §"Isenção content-only" abaixo).
2. **Parecer exigido** quando o diff toca código (`src/**`, `scripts/**`,
   `public/**`, `.github/**`… — tudo fora da allowlist). Vale um
   `docs/reviews/*-review.md` que:
   - tenha `verdict: APROVADO`;
   - declare `pr: "#N"` igual ao PR atual (**obrigatório** quando o campo existe —
     evita casar o parecer de outro PR cujo range é ancestral);
   - cubra o head do PR: `head:`/`range` iguais ao head, **ou** um ancestral do
     head cujo *drift* (commits entre o review e o head) toque só a allowlist.
     Push que mude **código** depois do review invalida o parecer — nova rodada.

O parecer é procurado **exclusivamente na `main`** (ref alvo `GATE2_TARGET_REF`,
por padrão `origin/main`; entra por PR docs-only **antes** do PR de código, como já
é a prática). Um `docs/reviews/*-review.md` que exista **só no diff do próprio PR**
é **ignorado** — um PR não pode forjar o próprio parecer (anti-forja; card
`t_e3f23a2e`). A lista de pareceres vem de `git ls-tree <ref alvo> docs/reviews` e
o conteúdo de `git show <ref alvo>:<path>`; a árvore do PR nunca é consultada (não há fallback para o disco/cwd — se o `git show` do ref alvo falhar, o candidato é descartado).

## Anti-forja — de onde o gate roda

O check **não** executa o script da árvore do PR. O passo materializa o conteúdo
de `scripts/` a partir do **ref base confiável** (`GATE2_TARGET_REF`, por padrão
`origin/main`) num diretório temporário (`git archive`) e roda
`node <tmp>/scripts/check-gate2-review.mjs` de lá. Assim, um PR que adultere
`scripts/check-gate2-review.mjs` — ou o classificador importado
`scripts/ci/classify-scope.mjs` — **não** consegue forjar o próprio veredito: o
gate que o julga é sempre o da `main`. É o mesmo padrão anti-forja dos jobs
`scope` de `ci.yml`/`security.yml`/`preview.yml` (checkout do `base.sha`).

O `fetch-depth: 0` do checkout é mantido: o **código** do gate vem do ref base,
mas o script continua lendo o repositório (cwd) via `git show`/`merge-base`/
`diff` contra os SHAs do PR. O passo é *fail-closed*: se o ref base não tiver
`scripts/check-gate2-review.mjs`, o `git archive`/`test -f` falha e o job fica
vermelho.

### Gatilho `pull_request_target` — anti-forja do próprio workflow

O passo acima protege o **código** do gate; faltava proteger a **definição** do
workflow. Em `pull_request` o GitHub executa o arquivo de workflow **trazido pelo
PR** (merge ref): um colaborador com push que editasse
`.github/workflows/gate2-review.yml` — trocando o `run:` do gate por `echo ok` —
neutralizaria o passo antes que ele rodasse, e o check obrigatório
`GATE 2 — parecer @sec` ficaria **verde sem parecer**.

O gatilho é `pull_request_target`: nesse evento o GitHub executa **sempre a
definição do branch padrão** (a `main`) — o workflow, e qualquer `actions/checkout`
sem `ref`, vêm do branch padrão do repositório base, nunca do PR
([docs: *Securely using `pull_request_target`*](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target);
a tabela de eventos registra `GITHUB_SHA`/`GITHUB_REF` = último commit/ref do
branch padrão). A edição trazida pelo PR é ignorada.
O desenho do job observa os cuidados do evento:

- o **checkout é explícito** do branch padrão
  (`ref: github.event.repository.default_branch` — o mesmo ref de onde o GitHub tira
  a definição; nunca o head/merge ref do PR), com `fetch-depth: 0` (o script usa
  `merge-base`/`diff`/`show` por SHA) e `persist-credentials: false` (nenhuma
  credencial fica na árvore). O `ref:` de propósito **não** usa nenhuma expressão
  `github.event.pull_request.*`/`github.head_ref`: o gate nunca faz checkout de
  código do PR — é o que a regra Semgrep `pull-request-target-code-checkout` (gate
  obrigatório) procura, e o job falha *fail-closed* se `GATE2_TARGET_REF` deixar de
  ser o branch padrão;
- o **head do PR entra apenas como objeto git** (`git fetch` de
  `refs/pull/<N>/head`, disponível inclusive para PRs de fork), validado contra o
  `head.sha` do evento — *fail-closed*. Nada da árvore do PR é escrito em disco
  nem executado; o gate só lê os objetos (`git show`/`diff`/`merge-base`);
- os valores do evento entram **só por `env:`** (nunca interpolados no texto do
  `run:`), com `PR_NUMBER`/base ref validados; o token do job é de **leitura**
  (`contents` + `pull-requests: read`);
- o único código executado continua sendo `scripts/` materializado do ref base
  (§Anti-forja acima — redundante com o novo gatilho, mantido como defesa em
  profundidade).

> Corolário operacional: como a definição vem da base, uma edição **deste
> workflow só passa a valer depois do merge** na `main`. Alterar o próprio gate
> não tem como ser testado pelo PR que o altera (valide em branch de prova ou
> depois do merge) — o gate não pode julgar a regra que ainda não está em vigor.

> **Pré-requisito de plataforma — Actions event policy (repo público).** Desde
> **02/12/2026** o GitHub **bloqueia o evento `pull_request_target` por padrão em
> repositórios públicos** (GitHub Free/Team/Enterprise Cloud), salvo quando uma
> **Actions event policy** aplicável o permite explicitamente
> ([doc: *Securely using `pull_request_target`*](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target#default-policy-for-pull_request_target);
> [changelog de 02/11/2026](https://github.blog/changelog/2026-11-02-pull_request-target-blocked-by-default-december-2/)).
> Sem a policy aplicável a este repositório, o run deste workflow **nem começa**:
> morre em **`startup_failure` antes de qualquer job** (annotation *"GitHub restricts
> `pull_request_target` on public repositories by default. To allow the event
> trigger, configure an Actions policy."*), o contexto obrigatório
> `GATE 2 — parecer @sec` **não é publicado** e **todo PR fica `BLOCKED`** (só resta
> o bypass `OrganizationAdmin`, que ignora o ruleset inteiro). A policy aplicável
> (enforcement **Active**, condição `workflow_path` =
> `.github/workflows/gate2-review.yml`, regra `restrict_action_events` com
> `allowed_events: ["pull_request_target"]`) é **pré-requisito operacional** do
> gatilho — não entra em diff, é *setting*:
> `POST /repos/estudemarxismo/site/actions/policies` (`gh api` precisa de permissão
> de **Administration** no repo; org-level exigiria `admin:org`). Conferência:
> **Settings → Actions → Policies** / *Policy insights*, ou
> `gh api repos/estudemarxismo/site/actions/policies` (esperado: **1 policy ativa**).

> Um tipo de commit (`chore`/`ci`/`test`/`style`) **não** isenta por si só: a
> allowlist é por **caminho**. `chore(assets)` que versiona `public/*.png`, ou
> `ci(...)` que mexe em `.github/**`, tocam o produto e continuam exigindo parecer
> — coerente com `AGENTS.md` §3 ("alterações triviais dispensam **spec**, mas ainda
> passam por branch + PR + checks").

## Isenção content-only

Um PR cujos arquivos estejam **todos** na faixa de conteúdo é isento — **por
caminho**, nunca por autor. A definição é a **mesma** do CI: o check carrega
`isContentPath` de [`scripts/ci/classify-scope.mjs`](../../scripts/ci/classify-scope.mjs)
(fonte única, sem regex duplicada; spec `pipeline-conteudo` §2.4/§3.3) — mas
**lido do ref alvo**, não da árvore do PR (ver "Anti-forja" abaixo).

- **Anti-forja (A1 da rodada 1 do parecer):** o workflow faz checkout do *merge
  ref* (PR + base) e roda `node scripts/check-gate2-review.mjs`, então um
  `import './ci/classify-scope.mjs'` faria o classificador **do PR** decidir a
  própria isenção — um PR que troca `isContentPath` por `return true` ficaria
  "isento" mesmo tocando `.github/**` e `scripts/**`, contra a spec §5 S. Por
  isso o check lê o classificador de `TARGET_REF:scripts/ci/classify-scope.mjs`
  (`git show origin/main:…`, a mesma fonte da allowlist) e o importa por
  `data:text/javascript;base64,…`.
- **Fail-safe:** se o classificador não existir no ref alvo (ex.: primeira vez
  que o arquivo entra na `main`), não exportar `isContentPath` ou falhar o
  import, a isenção content-only **não** é concedida — o PR passa a exigir
  parecer. Nunca se decide pela árvore do PR.
- **Defesa em profundidade:** qualquer caminho do diff em `scripts/**` ou
  `.github/**` veta a isenção content-only (lista de negação conservadora; não
  redefine "conteúdo", que continua vindo do classificador único).

- **Faixa de conteúdo:** `src/content/**` (extensões `.md`, `.mdx`, `.json`) e
  `public/media/**` (allowlist de mídia: `avif, webp, jpg, jpeg, png, gif, mp3,
  ogg, opus, m4a, wav, mp4, webm, pdf`). `.html`/`.svg` **não** entram (página
  mesma-origem ⇒ `code`); `src/content.config.ts` (arquivo, fora do diretório)
  ⇒ `code`.
- **All-or-nothing:** qualquer arquivo fora da faixa (ou lista vazia) ⇒ `code` ⇒
  parecer exigido. PR misto (ex.: `docs/**` + `src/content/**`) **não** é isento —
  separe em dois PRs.
- **Ordem:** a isenção é avaliada **depois** de draft/bot/rótulo e **depois** da
  docs-only, e **antes** da busca de parecer. `BOT_AUTHORS` e a allowlist
  docs-only ficam intactos: `estudemarxismo-cms[bot]` **não** é isento por autor
  (o mesmo app abre PR de `src/data/*.ts`, que é código).
- **`--no-renames`:** o diff do GATE 2 usa `git diff --name-only --no-renames`,
  então um rename de código → `src/content/**` aparece como **remoção + adição**
  (os dois caminhos) e o PR **não** é isento.
- **Parecer não muda nada:** a isenção não olha parecer — um PR content-only que
  também carrega um parecer antigo de outro PR continua isento (e vice-versa).

### Casos de teste (C1–C12)

Cobertos por [`tests/unit/gate2-content-exempt.test.ts`](../../tests/unit/gate2-content-exempt.test.ts)
(repo git temporário, `--mode enforce`; `origin/main` de cada fixture aponta para
o commit-base, como no CI):

| # | Cenário | Esperado |
| :--- | :--- | :--- |
| C1 | diff só em `src/content/**` | isento (`content-only`) |
| C2 | `src/content/**` + `public/media/<sha>.avif` | isento |
| C3 | `src/content/**` + `scripts/x.mjs` | não isento (exit 1) |
| C4 | `docs/x.md` + `src/content/**` (misto) | não isento |
| C5 | só `docs/**` / `CHANGELOG.md` | isento (`docs-only`, inalterado) |
| C6 | `content.config.ts` (arquivo) | não isento |
| C7 | rename `scripts/x.mjs` → `src/content/**` | não isento |
| C8 | content-only com `draft: true` | isento (ordem: draft antes) |
| C9 | `public/media/x.svg` / `.html` | não isento |
| C10 | content-only + parecer antigo de outro PR | isento |
| C11 | PR adultera `scripts/ci/classify-scope.mjs` (`isContentPath` → `true`) + código | não isento (classificador do ref alvo) |
| C12 | ref alvo **sem** o classificador | não isento (fail-safe) |

> C11 roda o check **copiado dentro** do repo do PR (como o CI, que executa o
> script do merge ref). Contra o código anterior (que importava o classificador
> irmão) ele fica vermelho — é a prova da regressão.

> **Fail-closed:** a isenção é puramente path-based; o `GATE2_MODE` e os rótulos
> de isenção seguem iguais. Nos jobs que dependem do `scope`
> (`security.yml`/`preview.yml`), o `if:` usa `!cancelled() && … != 'true'` para
> que um `scope` falho **não** vire *skipped = Success* (fail-open).

## Modos

| `GATE2_MODE` | Comportamento | Bloqueia merge? |
| :--- | :--- | :--- |
| `report` | nunca falha o job; emite `::warning` + step summary | não |
| `enforce` (**default**) | `exit 1` quando falta o parecer | sim — o check está em `required_status_checks` |

O check nasceu em **report-only** e virou **bloqueante** em 26/12/2026 (decisão
D1 do PO). As duas mudanças exigidas foram aplicadas:

1. `GATE2_MODE: enforce` no workflow (este PR);
2. `GATE 2 — parecer @sec` na lista `required_status_checks` do ruleset
   `protege-main` pelo `@maestro` (ver §Diff do ruleset abaixo).

`report` continua disponível como rollback/depuração, mas exige mudar o workflow.

## Validação (histórico real deste repositório)

| Cenário | PR/head | Esperado | Resultado |
| :--- | :--- | :--- | :--- |
| parecer existe mas head avançou com **código** e o parecer não declara `pr:` | `#87` (`b9e8356`) | FAIL | FAIL (exit 1) |
| `fix(deps)` sem parecer | `#101` | REPORT/FAIL | REPORT (`report`), FAIL (`enforce`) |
| `chore(assets)` sem parecer (não é docs-only) | `#103` | REPORT/FAIL | REPORT (`report`), FAIL (`enforce`) |
| PR docs-only | — | isento | isento |
| autor Dependabot | — | isento | isento |
| PR que edita o próprio `.github/workflows/gate2-review.yml` (passo do gate trocado por `echo`) sob `pull_request` | PR de prova `#123` (base `proof/prt-base`) | FAIL | **PASS forjado** — a definição do PR rodou (vulnerabilidade reproduzida ao vivo em 26/12/2026) |
| O mesmo PR com o passo forjado, sob `pull_request_target` (definição do branch padrão) | dry-run local (harness que executa os passos da definição do branch padrão) | FAIL | FAIL (`exit 1` — `❌ Sem parecer APROVADO`; o passo do PR não rodou) |
| `pull_request_target` declarado apenas num branch que não é o padrão | PR de prova `#122` | sem run | sem run — o gatilho/definição são lidos do **branch padrão**, não do PR nem da base |

Nota: `#87` é um **falso-positivo esperado** do modo estrito — o parecer
`destacar-na-timeline` foi escrito sem o campo `pr:` e sem congelar o head final.
É exatamente o tipo de caso que o modo report-only existe para medir antes de o
check virar bloqueante (o conserto é o `@sec` declarar `pr: "#N"` e `head:` no
frontmatter, como fazem os pareceres recentes do `cms`).

## Limites conhecidos

- **Plataforma — `pull_request_target` bloqueado em repo público.** Desde
  **02/12/2026** o GitHub **bloqueia o evento por padrão em repositório público**
  (Free/Team/Enterprise Cloud); o gatilho só opera com a **Actions event policy**
  descrita em §Gatilho. **Se a policy sumir** (ou nunca existir, como no estado que
  motivou o card `t_56f9aaeb`): o run cai em **`startup_failure` antes de qualquer
  job**, o contexto `GATE 2 — parecer @sec` **não é reportado** e **todo PR fica
  `BLOCKED`** — sem alternativa além do bypass `OrganizationAdmin` (abaixo). Onde
  conferir: **Settings → Actions → Policies** / *Policy insights*, ou
  `gh api repos/estudemarxismo/site/actions/policies` (esperado: **1 policy ativa**
  com `workflow_path` = `.github/workflows/gate2-review.yml`).
- **Bypass.** O ruleset `protege-main` lista `OrganizationAdmin` com
  `bypass_mode: always`. Um admin pode mesclar por cima de qualquer ruleset —
  inclusive deste check. Nenhum ruleset constrange o próprio admin; o que este
  check faz é tornar o caminho irregular **explícito e auditável**.
- **Anti-forja do passo *e* do workflow.** O passo do gate roda o **código** do
  ref base (§Anti-forja) e o **arquivo de workflow** também vem do ref base
  (§Gatilho `pull_request_target`): editar `.github/workflows/gate2-review.yml` no
  PR não neutraliza mais o check. Limite remanescente: o gatilho é
  `pull_request_target` com `branches: [main]`, então só PRs **contra a `main`**
  são avaliados — um PR cuja base seja outro branch não roda o gate (mesma
  limitação de antes e coerente com o ruleset `protege-main`, mas vale saber ao
  empilhar PRs).
- **O gate não julga o próprio gate.** Como a definição do workflow vem da base,
  uma alteração deste arquivo só entra em vigor **depois do merge**: durante o PR
  que a altera, ainda roda a definição antiga da `main`. Alteração do gatilho/passo
  tem de ser validada em branch de prova ou depois do merge (ver §Validação).
  Corolário: o PR que migra o gatilho **não consegue ficar verde no próprio check**
  (o contexto `GATE 2 — parecer @sec` não é reportado e o PR fica `BLOCKED`) —
  o merge depende do bypass de `OrganizationAdmin` do ruleset (o mesmo bypass
  acima), com a decisão do PO registrada no PR.
- **Repositório público.** Com `persist-credentials: false` o `git fetch` do head é
  **anônimo** — funciona porque `site`/`cms`/`schemas` são públicos. Se um deles
  virar privado, o passo precisa de credencial de leitura e a decisão de
  `persist-credentials` tem de ser revista.
- **Mesma classe nos irmãos.** `estudemarxismo/cms` e `estudemarxismo/schemas`
  usam o mesmo `gate2-review.yml` + `scripts/check-gate2-review.mjs`; a correção do
  **passo** está **em revisão** nos PRs `cms#234` / `schemas#24` (ambos **OPEN**:
  `cms#234` `DIRTY`, `schemas#24` `BLOCKED` — ainda **não** estão nos repos) e a do
  **gatilho** (`pull_request_target`) precisa ser replicada nos dois (cards de infra).
- **Squash.** Os PRs entram por squash, então o head do PR nunca aparece no
  histórico da `main`: casar parecer por SHA só funciona contra o head vivo do
  PR (é o caso de uso) — nunca contra a `main`.

## Diff do ruleset (aplicado em 26/12/2026 — decisão D1 do PO)

```text
PATCH /repos/estudemarxismo/site/rulesets/30040966
   "required_status_checks": [
     ...existentes...,
+    { "context": "GATE 2 — parecer @sec" }
   ]
```

## Operação

```bash
# rodar o check localmente (ex.: depurar um PR)
node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 87 \
  --base <base-sha> --head <head-sha> --author opedropontes --mode report
```
