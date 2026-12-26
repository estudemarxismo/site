---
feature: pipeline-conteudo
status: aprovado
area: infra
risco_provisorio: alto
risco_efetivo: alto
triagem:
  auth: true
  pii_menor: false
  contrato_cross_repo: true
  dinheiro: false
  migracao_destrutiva: false
contrato: nenhum
adr: [adr-0020]
issue: "#107"
branch: feat/issue-107-pipeline-conteudo
data: 25/12/2026
---

# Spec — pipeline-conteudo (faixa de conteúdo no CI/CD: isenção content-only no GATE 2, escopo nos scans, preview único, deploy por artefato e auto-merge)

## 1. Objetivo e escopo

- **Problema / motivação:** o portal é estático e o CMS publica conteúdo abrindo PRs neste repositório. O `ci.yml` já tem um fast-path content-only (`scope` → job `content`), mas **o resto do pipeline ainda trata conteúdo como código**:
  - `security.yml` roda os três scans em **todo** PR, sem classificação de escopo — os jobs `gitleaks` (`.github/workflows/security.yml:49`), `semgrep` (`:96`) e `trivy-fs` (`:161`) não têm `if:` nem existe job de escopo no workflow;
  - o GATE 2 exige parecer `@sec` para todo PR fora da allowlist docs-only (`scripts/check-gate2-review.mjs:156`) e `estudemarxismo-cms[bot]` não está em `BOT_AUTHORS` (`scripts/check-gate2-review.mjs:53`) — todo PR de conteúdo **trava** até aplicar o rótulo `gate2-exempt` na mão;
  - `preview.yml` refaz `npm ci` + build (`preview.yml:41-47`) logo depois de o job `content` do `ci.yml` já ter feito `astro check` + build (`ci.yml:198-203`);
  - na `main`, o `ci.yml` builda (`ci.yml:202-203`) e o `deploy.yml` builda **de novo** (`deploy.yml:55-61`);
  - a definição de "content-only" está inline e só no `ci.yml` (`CONTENT_RE` em `ci.yml:86`, `classify()` em `ci.yml:91-101`) — não é compartilhada com `security.yml`, `preview.yml` nem com o GATE 2.
- **Objetivo:** dar ao conteúdo editorial (só `src/content/**` + `public/media/**`) uma **faixa própria** no pipeline — 1 build por PR (com preview), GATE 2 isento de parecer, só `gitleaks` nos scans, deploy por artefato na `main` e auto-merge (squash) do PR aberto pelo app do CMS — mantendo **exatamente** o comportamento atual para PR de código e a allowlist docs-only intacta.
- **Dentro do escopo:**
  - **Classificador único** (scripts/ci/classify-scope.mjs): define `content` × `code`, usado por `ci.yml` (`scope`), `security.yml`, `preview.yml` e importado por `scripts/check-gate2-review.mjs`, mais os testes unitários (tests/unit/classify-scope.test.ts).
  - **GATE 2** (`scripts/check-gate2-review.mjs`): isenção **content-only** (path-based), análoga à docs-only; `docs/release-paths.txt` intacto; atualizar `docs/runbooks/gate2-review-check.md`.
  - **`security.yml`**: job de escopo; `semgrep` e `trivy-fs` condicionados por `if:` de job; `gitleaks` sempre roda.
  - **Preview único** no job `content` do `ci.yml` (`wrangler versions upload` + comentário `<!-- preview-url -->`); `preview.yml` deixa de rodar para content-only.
  - **Deploy por artefato**: `ci.yml` publica `dist/` como artefato na `main`; `deploy.yml` (`workflow_run`) baixa o artefato do run do CI do mesmo `head_sha` e roda `wrangler deploy` sem rebuild; fallback → build; `workflow_dispatch` manual continua buildando.
  - **Auto-merge (squash)** do PR de conteúdo aberto pelo app `estudemarxismo-cms[bot]` — mudança no `estudemarxismo/cms` (§7.2), em **card separado** no repo `cms`.
  - **Docs**: `docs/runbooks/gate2-review-check.md`, `docs/DEPLOY.md`, `CHANGELOG.md`; `docs/specs/README.md` (linha do índice).
- **Fora de escopo:**
  - alterar o ruleset `protege-main` (não é necessário: job skipped conta como sucesso — §3.2);
  - reduzir o build em si (Astro/Pagefind) ou mudar a lógica de dedup por árvore do `scope` (`ci.yml:120-153`);
  - Cloudflare Access nos previews (issue `site#50`) e a classificação *unlisted* do preview (`docs/DEPLOY.md:183`);
  - mudar o comportamento do PR de código (suíte integral + parecer `@sec`), a allowlist `docs/release-paths.txt` (`docs/release-paths.txt:34-35`) ou a lista `BOT_AUTHORS` (`scripts/check-gate2-review.mjs:53`);
  - adicionar `estudemarxismo-cms[bot]` a `BOT_AUTHORS` (exemptaria por autor os PRs de `src/data/*.ts` do webmaster — §3.3);
  - implementar o auto-merge neste repo (o código vive no `estudemarxismo/cms`, §7.2);
  - `AGENTS.md` (fora da allowlist docs-only → exigiria parecer; não é tocado).
- **Usuários / papéis afetados:** leitor do portal (nada muda no site publicado); escritor/revisor (o PR de conteúdo do CMS passa a mergear sozinho quando os checks passarem); webmaster (PRs de `src/data/*.ts` continuam exigindo parecer); PO / `@infra` (habilitar `allow_auto_merge` nas settings — §7.2); `@sec` (deixa de revisar PR de conteúdo puro).

## 2. Contratos (entrada, saída, erros)

### 2.1 Entrada

| Origem | Contrato (tipo/schema) | Validação na fronteira | Autorização |
| :--- | :--- | :--- | :--- |
| `GET /repos/{owner}/{repo}/pulls/{n}/files?per_page=100` (paginado) | lista de caminhos repo-relativos (`filename` **e** `previous_filename` de renome) | `--jq '.[] \| .filename, (.previous_filename // empty)'` → classificador | token do workflow (`contents: read` + `pull-requests: read`) |
| `GET /repos/{owner}/{repo}/compare/{base}...{head}` | `files[].filename` (+ `previous_filename`); **API trunca em 300 arquivos** | idem; `--source compare` rebaixa `>= 300` para `code` | idem |
| `git diff --name-only --no-renames <merge-base(base, head)> head` (GATE 2) | lista de caminhos do diff | `--no-renames` faz renome aparecer como remoção + adição (os dois caminhos) | checkout local do workflow `gate2-review.yml` |
| Artefato de build `dist-<sha40>` (`upload-artifact` → `download-artifact`) | diretório `dist/` do `npm run build` (`package.json` → build) | guarda `dist/index.html` não vazio antes do deploy (§3.6) | `actions: read` + `GITHUB_TOKEN` no `deploy.yml` |
| GraphQL `enablePullRequestAutoMerge` (app do CMS → site) | `pullRequestId` (node id do PR) + `mergeMethod: SQUASH` | token de instalação com `contents: write` + `pull_requests: write` (`cms · apps/api/src/git/github-app.ts:227-230`) | GitHub App `estudemarxismo-cms[bot]`, repo `site` |
| Conteúdo publicado pelo CMS | `src/content/<tipo>/<idioma>/<slug>.<mdx\|json>` (`src/content-schemas.ts:559-566`) + `public/media/<sha256-12>.<ext>` (`cms · apps/api/src/services/media-publish.ts:20`) | Zod no build do site (Content Layer) + `astro check` | PR no site pelo app do CMS |

### 2.2 Saída

| Saída | Contrato | Campos-chave | Observações |
| :--- | :--- | :--- | :--- |
| stdout do classificador | `content` ou `code` (uma linha) | — | sempre exatamente um dos dois; exit 0 sempre |
| `scope.outputs.content_only` / `.full` / `.reason` | `'true' \| 'false'` (string) | `ci.yml:63-65` (existentes) + `content_only` em `security.yml` e `preview.yml` | saída vazia equivale a `code` (os `if:` usam `!= 'true'`) |
| Artefato de build | `dist-<github.sha>` (40 hex) em `dist/` | `retention-days: 7`, `if-no-files-found: error` | credenciado ao `head_sha` pelo nome |
| Comentário de preview no PR | corpo com marcador `<!-- preview-url -->` + URL da versão | mesmo formato de `preview.yml:81-95` | **um** comentário por PR (atualizado no lugar por `ci.yml` ou `preview.yml`) |
| Resultado do GATE 2 | `isento — content-only (N arquivo(s) …)` ou `Parecer APROVADO localizado` | `render()` em `scripts/check-gate2-review.mjs:199` | step summary + annotation |

### 2.3 Erros padronizados

| HTTP / caso | `error` / resultado | Quando ocorre | Comportamento visível |
| :--- | :--- | :--- | :--- |
| classificador: lista vazia | `code` | API vazia/erro (`gh api … \|\| true`) | suíte integral (fail-safe) |
| classificador: exceção interna | `code` + `::warning` | bug, stdin inválido | suíte integral; job `scope` **não** falha |
| classificador: `>= 300` (compare) / `>= 3000` (pr-files) | `code` | truncamento da API | suíte integral |
| `scope` de `security.yml`/`preview.yml` | `content_only=false` | qualquer erro | jobs de código rodam (nunca skipped por falha do `scope`) |
| GATE 2 sem parecer e não isento | `exit 1` (`enforce`) | PR de código sem `verdict: APROVADO` | check `GATE 2 — parecer @sec` vermelho, merge bloqueado |
| artefato ausente/expirado | `steps.artifact.outcome=failure` | retenção vencida, run sem upload (caminho `full`) | `deploy.yml` builda (fallback); deploy sai igual |
| artefato presente mas sem `dist/index.html` | `exit 1` no guard | upload corrompido/parcial | deploy **falha** e não publica |
| `enablePullRequestAutoMerge` recusado | `{ enabled: false, reason }` + `logger.warn` | `allow_auto_merge=false`, PR já em auto-merge, app sem permissão, GraphQL `errors[]` | publish **não** falha; PR segue aberto para merge manual |
| `POST /graphql` fora do ar | idem | rede/5xx | idem |

### 2.4 Contrato do classificador (scripts/ci/classify-scope.mjs)

```text
node scripts/ci/classify-scope.mjs [--source paths|pr-files|compare]
  stdin  : um caminho repo-relativo por linha (formato GitHub: "/" e sem "./")
  stdout : content | code          (sempre exatamente uma linha)
  exit   : 0 sempre (erro interno ⇒ imprime "code" + ::warning no stderr)
```

| Regra | Definição (testável) |
| :--- | :--- |
| all-or-nothing | `content` **sse** a lista tem ≥ 1 caminho **e** todo caminho é de conteúdo; qualquer outro ⇒ `code` |
| caminho de conteúdo (1) | `^src/content/` **e** extensão ∈ `{.md, .mdx, .json}` |
| caminho de conteúdo (2) | `^public/media/` **e** extensão ∈ `{.avif, .webp, .jpg, .jpeg, .png, .gif, .mp3, .ogg, .opus, .m4a, .wav, .mp4, .webm, .pdf}` |
| caps de truncamento | `--source compare`: `>= 300` ⇒ `code`; `--source pr-files`: `>= 3000` ⇒ `code`; `--source paths`: sem cap |
| `--source` inválido | fora de `{paths, pr-files, compare}` ⇒ `code` + `::warning` no stderr (fail-safe: sem cap conhecido, um change-set truncado da API não pode ser classificado como `content`) |
| normalização | `\` → `/`, remove `./` inicial; **sem** fold de caixa; `^src/content/` exige a barra (não casa content.config.ts) |
| vazio | lista vazia ou só linhas em branco ⇒ `code` |
| renames | o chamador passa `filename` **e** `previous_filename`; o classificador não sabe de onde veio cada linha |
| exports | `CONTENT_PATH_PATTERNS`, `isContentPath(file)`, `classifyFiles(files, { source })` — importados por `scripts/check-gate2-review.mjs:54` (uma definição só, sem regex duplicada) |

- **Onde é chamado:** `ci.yml` job `scope` (PR: `--source pr-files`; main/dedup: `--source compare`, substituindo `CONTENT_RE`/`classify()` em `ci.yml:86,91-101` e o bloco `changed_count >= 300` de `ci.yml:140-143`); `security.yml` job `scope` (§3.4); `preview.yml` job `scope` (§3.5); `check-gate2-review.mjs` importa `isContentPath` (§3.3).
- **Confiança:** nos workflows de `security.yml`/`preview.yml` o `scope` faz **checkout do ref base** (`github.event.pull_request.base.sha`), não do head do PR — o script executado é o da `main`; no `ci.yml` o checkout do `scope` idem. A lista de caminhos vem sempre da API (nunca do working tree).
- **Testes:** tests/unit/classify-scope.test.ts (Vitest, `execFileSync(process.execPath, [script], { input })`): caminho de conteúdo (cada extensão), arquivo de código, misto, vazio, CRLF, `.\` do Windows, src/content.config.ts ⇒ code, public/mediaX/x.png ⇒ code, src/content/x.ts ⇒ code, public/media/x.html ⇒ code, public/media/x.svg ⇒ code, 299/300 (compare), 2999/3000 (pr-files), rename com `previous_filename` de código, `--source` inválido ⇒ `code` + `::warning` (A2) e exceção interna ⇒ `code`/exit 0/`::warning` (B6, via fd 0 ilegível).

## 3. Regras de negócio e requisitos de performance

### 3.1 Regras de negócio

| # | Regra (testável) | Justificativa | Evidência / teste |
| :--- | :--- | :--- | :--- |
| R1 | Existe **uma** definição de caminho de conteúdo (classificador); nenhum workflow nem o GATE 2 repete regex de `src/content/`/`public/media/` | evita divergência entre gates | `grep -R "src/content/" .github scripts` só acha o classificador (teste de invariante) |
| R2 | `content` só quando **todos** os arquivos são de conteúdo; qualquer outro, ou erro ⇒ `code` | fail-safe (decisão 7 do PO) | tests/unit/classify-scope.test.ts |
| R3 | Renome é classificado pelos **dois** caminhos (`filename` + `previous_filename`; `git diff --no-renames`) | fechar o furo "mover `.github/x.yml` → `src/content/x.mdx`" | teste de rename + `--no-renames` no GATE 2 |
| R4 | `gitleaks` roda **sempre** (PR e main, content-only ou não) | segredo em conteúdo é `[BLOQUEANTE]` | `security.yml:49-50` inalterado |
| R5 | `semgrep` e `trivy-fs` rodam em todo PR de código e em toda `main` de código | suíte integral do código | §3.2 + §3.4 |
| R6 | Os 8 contextos obrigatórios continuam sendo reportados em todo PR (job skipped = Success; nunca `paths:` no workflow) | sem mexer no ruleset `protege-main` | §3.2; teste de invariante em tests/unit/pipeline-conteudo.test.ts |
| R7 | Todo job obrigatório que depende do `scope` usa `if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}` (e `full == 'true'` no `ci.yml`) | sem `!cancelled()` o `if:` implícito é `success()`: `scope` falho ⇒ job **skipped = Success** (fail-open) | teste de invariante lê o `if:` dos jobs |
| R8 | O job `scope` de `security.yml`/`preview.yml` **nunca falha**: saída `false` em qualquer erro, exit 0 | idem R7 | teste de invariante + caso de erro no script |
| R9 | PR content-only é **isento** no GATE 2 (path-based), sem rótulo manual | decisão 1 do PO | tests/unit/gate2-content-exempt.test.ts |
| R10 | `BOT_AUTHORS`, `docs/release-paths.txt` e a regra docs-only não mudam | escopo cirúrgico | teste de invariante (`scripts/check-gate2-review.mjs:53-54`) |
| R11 | PR content-only: job `content` faz `astro check` + `build` + preview (`versions upload` + comentário) e `preview.yml` **não** roda | 1 build por PR | §3.5; teste de invariante lê `preview.yml` |
| R12 | Preview só em PR do próprio repo (`head.repo.full_name == github.repository`) e com os secrets só no step de upload | PR de fork não recebe secret | `preview.yml:22` (padrão) replicado |
| R13 | `wrangler` pinado em `4.174.0` nos três lugares (`preview.yml:56`, `deploy.yml:67`, job `content`) | política de pin (`docs/DEPLOY.md:39`) | teste de invariante |
| R14 | Na `main` content-only/dedup, o artefato `dist-<sha>` é publicado pelo job que já buildou; o `deploy.yml` baixa por `run-id` e **não** builda | 1 build por publicação | §3.6 |
| R15 | Artefato ausente/expirado ⇒ `deploy.yml` builda (fallback); `workflow_dispatch` sempre builda | disponibilidade do deploy | §3.6 |
| R16 | O build do artefato recebe as mesmas envs públicas do build do `deploy.yml` (`PUBLIC_CF_WEB_ANALYTICS_TOKEN`, `PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA`, `PUBLIC_BUILT_AT`) | artefato tem de reproduzir o build de hoje (`deploy.yml:55-61`) | teste de invariante + `docs/DEPLOY.md:97-108` |
| R17 | O kill-switch `ENABLE_CLOUDFLARE_DEPLOY` continua gateando o job inteiro (inclusive o download do artefato) | operação | `deploy.yml:21` inalterado |
| R18 | Auto-merge só é armado pelo **publish de conteúdo** do CMS, depois de o bookkeeping estar persistido (antes do 200; 409/500 não armam); falha é **não-fatal** e logada | decisão 5 do PO | §7.2; cms · apps/api/tests/github-app.test.ts |
| R19 | PR de código: suíte integral + parecer `@sec` — nenhuma regra desta spec muda um byte desse caminho | não regressão | `ci.yml:209-212` (`if: full == 'true'`) inalterado |
| R20 | `docs/release-paths.txt` e a allowlist docs-only seguem valendo (`docs-only` continua isento antes de content-only) | não regressão | `scripts/check-gate2-review.mjs:151-159` inalterado |

### 3.2 Faixa conteúdo × código (por workflow × job)

| Contexto obrigatório (ruleset `protege-main`, lido via API em 25/12/2026) | Workflow · job (nome exato) | PR content-only | PR de código |
| :--- | :--- | :--- | :--- |
| `Qualidade & Segurança` | `ci.yml` · `quality` (`ci.yml:210`) | **skipped → Success** | roda |
| `E2E & A11y (shard 1/2)` | `ci.yml` · `e2e` matrix (`ci.yml:298`) | **skipped → Success** | roda |
| `E2E & A11y (shard 2/2)` | `ci.yml` · `e2e` matrix (`ci.yml:298`) | **skipped → Success** | roda |
| `Lighthouse CI (mobile)` | `ci.yml` · `lighthouse` (`ci.yml:346`) | **skipped → Success** | roda |
| `Gitleaks (secret scan)` | `security.yml` · `gitleaks` (`security.yml:50`) | **roda** | roda |
| `Semgrep (SAST — fail-on ERROR)` | `security.yml` · `semgrep` (`security.yml:97`) | **skipped → Success** | roda |
| `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)` | `security.yml` · `trivy-fs` (`security.yml:162`) | **skipped → Success** | roda |
| `GATE 2 — parecer @sec` | `gate2-review.yml` · `gate2-parecer` (`gate2-review.yml:25`) | **roda → verde (isento content-only)** | roda → exige parecer |

| Job não obrigatório | Workflow | PR content-only | PR de código |
| :--- | :--- | :--- | :--- |
| `Escopo do gate` (`scope`) | `ci.yml:54` | roda | roda |
| `Content-only (Astro check + build + preview)` (`content`) | `ci.yml:171` | **roda** (check + build + preview) | skipped |
| `Escopo (content-only?)` (`scope`) | `security.yml` / `preview.yml` (novos) | roda | roda |
| `Build & Upload preview version` (`preview`) | `preview.yml:18` | **skipped** | roda |
| `Smoke pós-merge (dedup squash)` (`smoke`) | `ci.yml:380` | não roda (só main/dedup) | não roda (só main/dedup) |
| `Build & Deploy para estudemarxismo.com.br` | `deploy.yml:18` | não roda (só main) | não roda (só main) |

**Por que job skipped mantém o check verde (sem mexer no ruleset):** a documentação do GitHub é explícita — *"A job that is skipped will report its status as 'Success'. It will not prevent a pull request from merging, even if it is a required check"* (Status checks; Using conditions to control job execution). O contexto é **reportado** pelo job (conclusão `skipped`, tratada como `success` para `required_status_checks`), então o ruleset `protege-main` — que exige os 8 contextos sem `integration_id` — fica satisfeito sem alteração.

**O que quebraria isso (proibido):** filtro de caminho no **workflow** (`on.pull_request.paths:`), porque aí o contexto **nunca é reportado** e fica "Expected — waiting for status to be reported" → merge bloqueado (Troubleshooting required status checks: *"A workflow is skipped by path filtering … Associated checks stay in a Pending state and block merging"*). Por isso: os workflows continuam disparando em todo PR e só os **jobs** são condicionados.

**Fail-closed do `if:` (R7/R8).** Um job com `needs: scope` e `if: needs.scope.outputs.content_only != 'true'` tem, por padrão, o `success()` implícito no `if:` — se o `scope` **falhar**, o job fica skipped e o GitHub reporta `Success` (Troubleshooting: *"A job depends on a failed job → the dependent job is skipped and may not block merging"*). A forma segura, usada em todo job que depende do `scope` em `security.yml`/`preview.yml`:

```yaml
if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}
```

- `!cancelled()` remove o `success()` implícito → `scope` falho ainda roda o job (fail-closed);
- `!= 'true'` trata saída vazia/falha como `code` → suíte integral;
- run cancelada (concurrency) continua pulando.

(No `ci.yml`, os `if:` existentes de `quality`/`e2e`/`lighthouse`/`content`/`smoke` **não** são alterados nesta feature — `ci.yml:174,212,300,348,383` — para não mudar o caminho de código; a dívida do mesmo padrão lá fica registrada em §5.1 R8.)

### 3.3 GATE 2 — isenção content-only (scripts/check-gate2-review.mjs)

Regra nova, inserida **depois** das isenções atuais (draft/bot/rótulo) e **depois** da docs-only, antes da busca de parecer:

```text
changed = git diff --name-only --no-renames $(git merge-base BASE_SHA HEAD_SHA) HEAD_SHA
se changed ≠ ∅ e every(isContentPath) ⇒ exempt = "content-only (N arquivo(s) …)"
```

| # | Regra | Detalhe |
| :--- | :--- | :--- |
| G1 | Isenção é **por caminho**, nunca por autor | `BOT_AUTHORS` (`scripts/check-gate2-review.mjs:53`) e `DEFAULT_ALLOWLIST` (`:54`) ficam como estão; `estudemarxismo-cms[bot]` **não** entra (o app também abre PR de src/data/navigation.ts, faq.ts, footer.ts, category-meta.ts — `cms · apps/api/src/routes/webmaster-navigation.ts:111`) |
| G2 | `isContentPath` é importado do classificador (§2.4) | sem segunda regex |
| G3 | `--no-renames` no diff do GATE 2 | renomear de código para `src/content/` aparece como remoção + adição → `code` |
| G4 | All-or-nothing | PR misto (ex.: `docs/**` + `src/content/**`) **não** é isento — separar em dois PRs |
| G5 | Interação com `pr:`/`head:`/drift | **inalterada**: a isenção é avaliada antes do parecer; a checagem de drift (`scripts/check-gate2-review.mjs:186-192`) continua usando só `isAllowlisted` |
| G6 | Nada muda para docs-only | `scripts/check-gate2-review.mjs:151-159` e `docs/release-paths.txt:34-35` intactos; docs-only continua isento mesmo vindo antes |
| G7 | diff vazio continua isento ("diff vazio", `:161-164`) | e a isenção content-only exige `changed ≠ ∅` |
| G8 | Saída visível | `## ✅ Isento — content-only (N arquivo(s) na faixa de conteúdo)` no step summary (`:208`) |
| G9 | `GATE2_MODE` e rótulos de isenção inalterados | `gate2-review.yml:35` continua `enforce` |

**Casos de teste (tests/unit/gate2-content-exempt.test.ts — repo git temporário, `--mode enforce`, `--pr`, `--base`, `--head`):**

| # | Cenário | Esperado |
| :--- | :--- | :--- |
| C1 | diff só em `src/content/textos/pt-br/x.mdx` | exit 0, `Isento — content-only` |
| C2 | diff em `src/content/...` + `public/media/<sha>.avif` | exit 0, isento |
| C3 | diff em src/content/... + scripts/x.mjs | exit 1 (enforce), "Sem parecer" |
| C4 | diff em docs/x.md + src/content/... | exit 1 (misto não é isento) |
| C5 | diff só em `docs/**` / `CHANGELOG.md` | exit 0, `docs-only` (inalterado) |
| C6 | diff em content.config.ts (arquivo, não diretório) | exit 1 |
| C7 | rename scripts/x.mjs → `src/content/textos/pt-br/x.mdx` | exit 1 |
| C8 | PR content-only com `draft: true` | isento por draft (ordem das isenções) |
| C9 | public/media/x.svg e public/media/x.html | exit 1 |
| C10 | PR content-only que também carrega parecer antigo de outro PR | isento (a isenção não depende de parecer) |

### 3.4 `security.yml` — escopo

- **Novo job `scope`** (nome `Escopo (content-only?)`), `runs-on: ubuntu-latest`, `timeout-minutes: 5`, `permissions: {contents: read, pull-requests: read}`, `outputs: content_only`.
  1. checkout do **ref base** (`ref: ${{ github.event.pull_request.base.sha || github.sha }}`, pin `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1`, `persist-credentials: false`) — o script executado é o da `main`, não o do PR;
  2. **PR:** `gh api "repos/$REPO/pulls/$PR_NUMBER/files?per_page=100" --paginate --jq '.[] | .filename, (.previous_filename // empty)'` → `node scripts/ci/classify-scope.mjs --source pr-files`;
  3. **push na `main`:** `gh api "repos/$REPO/compare/$BEFORE...$HEAD" --jq '.files[] | .filename, (.previous_filename // empty)'` → `--source compare`;
  4. `content_only=true` só quando a saída for exatamente `content`; qualquer outra coisa (incluindo erro) ⇒ `false`; o step sai **0** sempre (R8).
- **`semgrep`** e **`trivy-fs`**: ganham `needs: scope` e `if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' }}`. Todo o resto dos jobs (instalação pinada, baseline, gate de achado, SBOM, guarda fail-closed de 0 targets) fica **byte a byte** igual (`security.yml:96-231`).
- **`gitleaks`**: sem `needs` e sem `if` — roda sempre (`security.yml:49-94`), inclusive em content-only e na `main` (histórico completo = baseline).
- `permissions` de topo (`security.yml:45-46`), `concurrency` (`:41-43`) e artefatos (`gitleaks-report`, `semgrep-report`, `trivy-fs-report`) inalterados.
- Custo: o job `scope` extra (~20 s) roda em todo PR; em content-only poupa `semgrep` (timeout 20 min) e `trivy-fs` (timeout 20 min).

### 3.5 Preview único no job `content` (`ci.yml`)

| Item | Especificação |
| :--- | :--- |
| Permissões do job `content` | `contents: read`, `packages: read`, **`pull-requests: write`** (comentário) — `ci.yml:177-179` + o novo |
| Steps de preview | `if: github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository` (guard de fork, mesmo de `preview.yml:22`) |
| Upload | `npx --yes wrangler@4.174.0 versions upload` com `tee wrangler-preview.log`; `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` **só no env desse step** (menor privilégio) — mesmo pin de `preview.yml:56` |
| URL | mesma extração de `preview.yml:61-64` (grep de `preview url` → fallback `*.workers.dev`); sem URL ⇒ step falha (não silencia) |
| Comentário | marcador `<!-- preview-url -->` (o mesmo de `preview.yml:82`) — cria se não existir, **atualiza no lugar** se existir (`gh api PATCH`), pelo `GITHUB_TOKEN` |
| Texto do comentário | passa a dizer "gerada pelo pipeline de preview (`ci.yml` job `content` ou `preview.yml`) — não é produção" (o rodapé atual cita só `preview.yml`) |
| Build | `npm run build` com `PUBLIC_CF_WEB_ANALYTICS_TOKEN: ${{ vars.CF_WEB_ANALYTICS_TOKEN }}` (paridade com `preview.yml:46`) |
| `astro check` | continua só no PR (`ci.yml:199`) |
| `timeout-minutes` | 10 → **15** (o job absorve o upload de preview; mesmo teto de `preview.yml:23`) |
| Concorrência | `ci.yml` já cancela a run anterior do mesmo ref (`ci.yml:10-12`) — push novo cancela o upload antigo |

**`preview.yml`**: ganha um job `scope` com o mesmo contrato de §3.4 (checkout do base + classificador) e o job `preview` passa a:

```yaml
  preview:
    needs: scope
    if: ${{ !cancelled() && needs.scope.outputs.content_only != 'true' && github.event.pull_request.head.repo.full_name == github.repository }}
```

O resto de `preview.yml` (permissões, concurrency, build, upload, comentário) fica **igual** — é o rollback natural (§3.7).

### 3.6 Deploy por artefato

| Etapa | Especificação |
| :--- | :--- |
| Quem publica | jobs que **já buildam** na `main`: `content` (`if: github.event_name == 'push'`, `ci.yml:174`) e `smoke` (`ci.yml:383`). Mutuamente exclusivos (`content_only == 'true'` × `content_only != 'true'`) ⇒ **um** artefato por run, sem build extra |
| Nome / retenção | `dist-${{ github.sha }}` · `path: dist` · `retention-days: 7` · `if-no-files-found: error` (`actions/upload-artifact` pinado como em `security.yml:89`) |
| Envs do build na main | step `Compute build metadata` (mesmo cálculo de `deploy.yml:44-53`) → `PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA` (`github.sha` curto), `PUBLIC_BUILT_AT`; e `PUBLIC_CF_WEB_ANALYTICS_TOKEN: ${{ vars.CF_WEB_ANALYTICS_TOKEN }}` (R16) — sem isso o artefato perde rodapé/analytics que o deploy injeta hoje |
| Caminho `full` na `main` | **não** publica artefato (não há build único: `e2e` ×2 e `lighthouse` buildam cada um) → o deploy builda (fallback = comportamento atual). Sem build novo na `main` |
| `deploy.yml` permissões | `contents: read`, `packages: read`, **`actions: read`** (para baixar artefato do outro run) |
| Download | `actions/download-artifact` (pin por SHA; v4+) com `if: github.event_name == 'workflow_run'`, `continue-on-error: true`, `name: dist-${{ github.event.workflow_run.head_sha }}`, `run-id: ${{ github.event.workflow_run.id }}`, `github-token: ${{ secrets.GITHUB_TOKEN }}`, `path: dist` |
| Verificação de `head_sha` | o **nome** carrega o sha completo e o download é restrito ao `run-id` do CI daquele `workflow_run` ⇒ só baixa o artefato do build do mesmo `head_sha`; `workflow_run.head_sha` é o sha que o CI buildou (`github.sha` na `main`) |
| Guarda de integridade | com download ok: `test -s dist/index.html` e `test -d dist/pagefind`; falha ⇒ `exit 1` (deploy não publica artefato parcial) |
| Fallback | steps `npm ci` + `Compute build metadata` + `build` (os de hoje, `deploy.yml:41-61`) com `if: steps.artifact.outcome != 'success'` |
| `workflow_dispatch` | sem `workflow_run` ⇒ download não roda ⇒ build (comportamento manual de hoje, `docs/DEPLOY.md:61-69`) |
| Kill-switch | `if:` do job (`deploy.yml:21`) inalterado — gateia também o download |
| Corrida deploy × CI | `concurrency` do `ci.yml` cancela a run anterior; `workflow_run` de run `cancelled` não passa no `if` (`conclusion == 'success'`, `deploy.yml:21`); `deploy.yml` mantém `concurrency: deploy-production` (`deploy.yml:13-15`) |
| Deploy | `npx --yes wrangler@4.174.0 deploy` inalterado (`deploy.yml:67`) |

### 3.7 Rollback e desligamento

| Alvo | Como desligar | Efeito |
| :--- | :--- | :--- |
| Auto-merge (sem deploy) | GitHub → Settings → General → Pull Requests → **desmarcar "Allow auto-merge"** (`allow_auto_merge=false`, hoje já `false`) | a mutation falha; o publish loga `warn` e o PR segue aberto para merge manual |
| Auto-merge (código) | `git revert` do PR do `cms` (§7.2) | o publish volta a não armar auto-merge |
| GATE 2 bloqueante | `GATE2_MODE: report` em `gate2-review.yml:35` | o check deixa de falhar (rollback documentado em `docs/runbooks/gate2-review-check.md:44-58`) |
| Faixa de conteúdo | `git revert` do PR de implementação no `site` (ordem: revert do `cms` → revert do `site`) | `ci.yml`/`security.yml`/`preview.yml`/GATE 2 voltam ao estado de `b81d5f4` |
| Preview | `preview.yml` foi preservado (só ganhou o job `scope`) — reverter o `scope`/`guard` restaura o comportamento anterior a qualquer momento | preview volta a rodar em todo PR |
| Deploy por artefato | reverter `deploy.yml` + os uploads | deploy volta a buildar sempre |
| Docs-only | inalterado: `docs/release-paths.txt` não é tocado | nenhum efeito |

### 3.8 Performance

| Métrica | Alvo | Como medir |
| :--- | :--- | :--- |
| Builds por PR content-only | **1** (hoje 2: job `content` + `preview.yml`) | contagem dos jobs de build na run do PR |
| Builds por publicação content-only na `main` | **1** (hoje 2: `ci.yml` + `deploy.yml`) | log do `deploy.yml`: step de download presente, step de build pulado |
| PR de código — tempo de parede | inalterado (objetivo declarado: PR ≤ 6 min, `ci.yml:15`) | comparar a run de um PR de código antes/depois |
| Custo de runner em PR content-only | cai os 2 jobs de scan (`semgrep` 20 min, `trivy-fs` 20 min de timeout) | lista de jobs da run |

## 4. Casos de borda

| # | Cenário | Comportamento esperado | Coberto por |
| :--- | :--- | :--- | :--- |
| B1 | PR só com `src/content/**` (.md/.mdx/.json) e `public/media/**` | content-only: `content` + preview, `gitleaks`, GATE 2 isento; `semgrep`/`trivy-fs`/`quality`/`e2e`/`lighthouse` skipped; `preview.yml` skipped | teste unit. + verificação V1 |
| B2 | PR toca 1 arquivo em `scripts/` ou `.github/` | `code` → suíte integral + parecer `@sec` | V2 |
| B3 | PR de conteúdo com rename cujo `previous_filename` é de código | `code` | teste de rename (R3) |
| B4 | compare com 300 arquivos / PR com 3000 arquivos | `code` (truncamento) | tests/unit/classify-scope.test.ts |
| B5 | API devolve lista vazia ou erra | `code` | idem |
| B6 | classificador lança exceção | imprime `code`, exit 0; `scope` não falha | idem |
| B7 | PR content-only de **fork** | `content` roda sem preview (guard de fork); `preview.yml` e `security` seguem a mesma guarda; GATE 2 isento | V1 (variante) |
| B8 | PR misto `docs/**` + `src/content/**` | não isento no GATE 2 | C4 |
| B9 | `src/content/.gitkeep` ou arquivo sem extensão da allowlist | `code` (fail-safe) | teste de extensão |
| B10 | Artefato expirado (retenção 7 dias) ou inexistente (caminho `full`) | `deploy.yml` builda (fallback) | V5 |
| B11 | Artefato presente sem `dist/index.html` | deploy falha sem publicar | teste de invariante + V5 (simulado) |
| B12 | `workflow_dispatch` manual | builda (sem download) | V6 |
| B13 | Push na `main` cancela o CI anterior | `workflow_run` cancelled não passa no `if` → deploy não roda | `deploy.yml:21` |
| B14 | PR content-only ganha commit de código | vira `code`: `preview.yml` roda e **atualiza o mesmo** comentário `<!-- preview-url -->` | teste de invariante (marcador único) |
| B15 | `allow_auto_merge=false` quando o CMS tenta armar auto-merge | mutation falha não-fatal; publish ok; PR aberto | teste no `cms` (§7.2) |
| B16 | PR content-only que já tem parecer na base | continua isento (isenção não olha parecer) | C10 |
| B17 | Squash em que a `main` andou (árvore ≠ head do PR) | `ci.yml` `full=true` → suíte integral → deploy builda | lógica existente `ci.yml:120-153` |
| B18 | content.config.ts (arquivo, fora do diretório) | `code` (regex exige `src/content/`) | teste |
| B19 | Segredo num `.mdx` de conteúdo | `gitleaks` reprova o PR (roda sempre) + push protection do GitHub | V1 variante / R4 |
| B20 | PR de conteúdo com 20 arquivos `.mdx` | `content_only` (sem cap no modo pr-files até 2999) | teste |

## 5. Modelagem de ameaças (STRIDE)

| Categoria | Ameaça (como o ataque ou erro explora) | Mitigação obrigatória | Evidência (`path:line`) ou teste |
| :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | PR forja "content-only" adulterando o próprio classificador ou o workflow (no evento `pull_request` o workflow roda a partir do merge ref e um script local seria lido do head do PR) | `scope` de `security.yml`/`preview.yml`/`ci.yml` faz **checkout do ref base** e executa o classificador da `main`; a lista de caminhos vem da API; a allowlist do GATE 2 já é lida do ref alvo, não do PR; PR que toca `.github/**` ou `scripts/**` nunca é `content` | `scripts/check-gate2-review.mjs:77` (precedente: allowlist do `TARGET_REF`); R2/R3; teste de invariante do checkout base |
| **T** — Adulteração (Tampering) | MDX do PR de conteúdo injeta HTML cru, `<script>`, `import` ou expressão `{…}` — que o build executa/emite (o serializer do CMS não sanitiza o corpo: `cms · apps/api/src/git/serializer.ts:150`, e há `import` real em `src/content/analises/pt-br/como-ler-o-capital.mdx:30`) | a isenção é só de **parecer**: o build + `astro check` + Zod continuam sendo o gate; allowlist de extensão dentro de `src/content/**` e `public/media/**`; CSP com `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'` e `frame-ancestors 'none'` (`public/_headers`); **risco residual** documentado em §5.1 R3 (escritor do CMS consegue, hoje, colocar expressão no corpo) — mitigação recomendada: guard no build que rejeite `<script`/`import` fora da allowlist de componentes (D2) | `docs/DEPLOY.md:463` (CSP e `wasm-unsafe-eval`); `scripts/check-gate2-review.mjs:156` (isenção nova); teste C1–C3/C9 |
| **R** — Repúdio (Repudiation) | auto-merge apaga o ato humano do merge — "quem publicou isto?" | o PR e o commit continuam atribuídos ao app `estudemarxismo-cms[bot]`; o webhook grava `mergedBy` e `mergeCommitSha` no `audit_log` (`cms · apps/api/src/routes/webhooks.ts:381`) e emite `revision_events` (`cms · apps/api/src/routes/webhooks.ts:359`); o bypass de admin continua explícito e auditável | `docs/runbooks/gate2-review-check.md:78` (bypass auditável); teste `cms` do webhook (merge por bot) |
| **I** — Vazamento de dados (Information disclosure) | o job `content` passa a segurar `CLOUDFLARE_API_TOKEN` + `pull-requests: write` enquanto builda conteúdo do PR (que pode executar código no runner) | secrets só no **env do step** de upload; guard de fork; a exposição **já existe hoje** em `preview.yml` (mesmo build + mesmos secrets) — a feature não amplia a fronteira; preview segue *unlisted* (sem promoção a produção) e sem PII nova | `docs/DEPLOY.md:183` (classificação *unlisted*); `preview.yml:52-53`; teste de invariante (secrets só no step) |
| **D** — Negação de serviço (Denial of service) | PR de conteúdo patológico (arquivo gigante, centenas de arquivos, expressão custosa) trava fila/build; ou doS no classificador | cap de 300/3000 do classificador; `timeout-minutes` do job `content` (15) e do `scope` (5); `concurrency` com `cancel-in-progress` em `ci.yml`/`security.yml`/`preview.yml`; classificador é filtro puro (~1 s, sem rede) | `docs/runbooks/gate2-review-check.md:17` (custo do check); testes de cap; R4 |
| **E** — Elevação de privilégio (Elevation of privilege) | auto-merge passa a mesclar sozinho um caminho que antes exigia parecer; o app ganha poder de armar merge | isenção do GATE 2 é **path-based** e estreita (allowlist de extensão); `estudemarxismo-cms[bot]` **não** é isento por autor (`BOT_AUTHORS` intacto); auto-merge só no call site do publish de conteúdo, nunca nas rotas webmaster (`cms · apps/api/src/routes/webmaster-navigation.ts:111` → `src/data/*.ts` = código); mutation não-fatal; `allow_auto_merge` é kill-switch global; ruleset exige os 8 contextos | `scripts/check-gate2-review.mjs:53` (`BOT_AUTHORS` inalterado); `cms · apps/api/src/git/github-app.ts:227-230`; §7.2 |

### 5.1 Riscos operacionais e mitigação

| # | Risco | Prob. | Impacto | Mitigação / decisão |
| :--- | :--- | :--- | :--- | :--- |
| R1 | **Exceção indevida** — código passando como conteúdo | baixa | alto | classificador all-or-nothing + allowlist de extensão + `previous_filename` + `--no-renames` + checkout do base + testes unitários; PR que toca `.github/**`/`scripts/**` é sempre `code` |
| R2 | **Segredo em conteúdo** | baixa | alto | `gitleaks` roda sempre (content-only inclusive) + push protection do GitHub (`cms · apps/api/src/git/github-app.ts:27`) + `.gitleaks.toml`; achado em conteúdo segue `[BLOQUEANTE]` |
| R3 | **MDX/HTML cru** em `src/content/**` | média | alto | o build/`astro check` segue como gate; CSP atual limita (mas permite `unsafe-inline`, por causa do Pagefind). **Residual:** um escritor do CMS pode pôr `import`/`{expressão}` no corpo (serializer repassa, `cms · apps/api/src/git/serializer.ts:150`) e isso roda no runner do CI. Mitigação recomendada (fora do escopo, D2): guard no build rejeitando HTML cru/`import` fora da allowlist de componentes; **decisão consciente do PO** sobre o trade-off |
| R4 | **Artefato ausente/expirado** | média | baixo | fallback build (§3.6) + `retention-days: 7` + guarda `dist/index.html` |
| R5 | **Auto-merge publica antes de revisão humana da preview** | alta (é o desenho) | médio | decisão consciente do PO (25/12/2026): o PR do CMS já é o resultado da revisão editorial no CMS (rascunho → revisor → publish); o preview é QA de layout, não canal de aprovação (`docs/DEPLOY.md:229-233`). O merge só ocorre quando os checks content-only + Gitleaks passam |
| R6 | **Corrida deploy × CI** | baixa | médio | `concurrency` + `conclusion == 'success'` (`deploy.yml:21`) + `concurrency: deploy-production`; run cancelada não dispara deploy |
| R7 | **Ruleset `require_extra_approval_for_unattributed_changes: true`** (lido via API em 25/12/2026) pode exigir aprovação extra em PR aberto por app mesmo com `required_approving_review_count: 0` (a doc fala em "Copilot", mas há relatos de bloqueio de PR de app com 0 aprovações) | média | alto (bloqueia o auto-merge) | **verificar no 1º PR assistido** (V6). Se bloquear: o PO decide (fora de escopo alterar o ruleset hoje) — opções: `false` nesse parâmetro ou `gate2-exempt`/merge manual |
| R8 | **`scope` falho ⇒ job skipped = Success** (fail-open) | baixa | alto | R7/R8: `!cancelled()` nos jobs novos de `security.yml`/`preview.yml` + `scope` que nunca falha. **Residual**: os `if:` de `ci.yml` (`ci.yml:212,300,348`) continuam com o `success()` implícito (pré-existente) — dívida registrada, fora do escopo para não alterar o caminho de código |
| R9 | **Dedup por árvore não casa quando a `main` andou** | alta | baixo (custo) | nesse caso a `main` roda a suíte integral e o deploy builda (fallback, como hoje) — sem perda de gate; otimizar é follow-up |
| R10 | `public/media` com `.html`/`.svg` (página mesma-origem) | baixa | médio | allowlist de extensão de mídia (§2.4); fora dela ⇒ `code` ⇒ parecer |
| R11 | Auto-merge armar em PR que não é de conteúdo (regressão no `cms`) | baixa | alto | método separado, chamado só no call site do publish de conteúdo (`cms · apps/api/src/routes/publish.ts:1133`); rotas webmaster não chamam; teste no `cms` |

## 6. Fluxos e máquina de estados

```mermaid
flowchart TD
    PR["PR aberto / atualizado"] --> SC["scope · classify-scope.mjs (checkout do base)"]
    SC -->|content| C["ci.yml · content: astro check + build + preview (versions upload + comentário)"]
    SC -->|content| GL["security.yml · gitleaks"]
    SC -->|content| G2C["GATE 2 · isento content-only"]
    SC -->|code| Q["ci.yml · quality + e2e 1/2 + e2e 2/2 + lighthouse"]
    SC -->|code| SEC["security.yml · gitleaks + semgrep + trivy-fs"]
    SC -->|code| G2K["GATE 2 · exige parecer APROVADO"]
    C --> APP{"PR aberto pelo app do CMS?"}
    APP -->|sim| AM["auto-merge SQUASH armado (GraphQL)"]
    AM --> M["checks verdes → merge squash na main"]
    APP -->|não| H["revisão humana / GATE 2"]
    G2C --> M
    M --> CI["ci.yml (push main) · scope"]
    CI -->|content ou dedup| ART["build + upload-artifact dist-sha"]
    CI -->|full| FB["sem artefato"]
    ART --> W["workflow_run (success)"]
    FB --> W
    W --> D{"artefato dist-head_sha no run?"}
    D -->|sim| DL["download-artifact + guarda dist/index.html"]
    D -->|não| BL["fallback: npm ci + build"]
    DL --> DEP["wrangler@4.174.0 deploy"]
    BL --> DEP
```

```mermaid
sequenceDiagram
    autonumber
    participant GH as GitHub (main)
    participant CI as ci.yml
    participant AR as Actions Artifacts
    participant DP as deploy.yml
    participant CF as Cloudflare Workers
    GH->>CI: push (head_sha = github.sha)
    CI->>CI: scope (content_only | dedup | full)
    alt content-only (main) ou dedup-squash
        CI->>CI: build com PUBLIC_APP_VERSION / PUBLIC_COMMIT_SHA / PUBLIC_BUILT_AT / PUBLIC_CF_WEB_ANALYTICS_TOKEN
        CI->>AR: upload-artifact dist-<head_sha> (7 dias)
    else caminho full
        Note over CI: nenhum build único → sem artefato
    end
    CI-->>DP: workflow_run (conclusion=success, run-id, head_sha)
    DP->>DP: checkout ref = workflow_run.head_sha
    alt workflow_run e artefato presente
        DP->>AR: download-artifact name=dist-<head_sha>, run-id=<id do CI>
        DP->>DP: guarda dist/index.html não vazio
    else ausente, expirado ou workflow_dispatch
        DP->>DP: npm ci + build (fallback)
    end
    DP->>CF: npx wrangler@4.174.0 deploy
```

## 7. Especificação de integração

| Integração | Direção | Contrato / protocolo | Versão / pin | Permissões / segredo | Tratamento de falha |
| :--- | :--- | :--- | :--- | :--- | :--- |
| GitHub REST `pulls/{n}/files` (paginado) | consumidor | `filename` + `previous_filename` | API `2022-11-28` (como `cms · apps/api/src/git/github-app.ts:266`) | `GITHUB_TOKEN` com `pull-requests: read` | lista vazia/erro ⇒ `code` |
| GitHub REST `compare/{base}...{head}` | consumidor | `files[]` (cap 300) | idem | `contents: read` | `>= 300` ⇒ `code` |
| GitHub Artifacts (`upload-artifact` / `download-artifact`) | produtor (`ci.yml`) → consumidor (`deploy.yml`) | `dist-<sha40>`, `run-id`, `github-token` | v4.x **pinado por SHA** (como `security.yml:89`) | `actions: read` + `GITHUB_TOKEN` | ausente ⇒ fallback build; corrompido ⇒ falha |
| GitHub GraphQL `enablePullRequestAutoMerge` | CMS → site | `pullRequestId` (node id) + `mergeMethod: SQUASH` | GraphQL v4 | installation token do App (`contents: write`, `pull_requests: write`) | `errors[]`/HTTP ≠ 200 ⇒ `{enabled:false}` + `warn`; publish segue |
| Cloudflare `wrangler versions upload` | `ci.yml` (`content`, PR) e `preview.yml` | versão não promovida + URL de preview | **`wrangler@4.174.0`** (exato) | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (só no step) | sem URL ⇒ step falha |
| Cloudflare `wrangler deploy` | `deploy.yml` | Static Assets (`wrangler.jsonc`) | **`wrangler@4.174.0`** | idem | rollback por versão (`docs/DEPLOY.md:117-138`) |
| `@estudemarxismo/shared` | consumidor | schemas Zod do conteúdo (inalterado) | `1.5.0` (pin exato, `package.json`) | `GITHUB_TOKEN` (`packages: read`) | `astro check`/build reprovam |
| Publish do CMS → `site` | produtor (`cms`) → consumidor (site) | `src/content/<tipo>/<idioma>/<slug>.<mdx\|json>` + `public/media/**` | `—` | app `estudemarxismo-cms[bot]` | Zod no build; Gitleaks; GATE 2 |

- **Envs novas:** **nenhuma**. Novas leituras de itens existentes: `vars.CF_WEB_ANALYTICS_TOKEN` no `ci.yml` (já existe, `docs/DEPLOY.md:82`); secrets `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` no job `content` (já existem, `docs/DEPLOY.md:79-81`). **Setting novo (pré-requisito de implantação):** `allow_auto_merge = true` no repo `estudemarxismo/site` (hoje `false`, lido via API em 25/12/2026) — `@infra`/Maestro.
- **Migrações:** `N/A — sem banco e sem mudança de schema de conteúdo`.
- **Contrato cross-repo:** os caminhos do publish do CMS (`src/content-schemas.ts:559-566` e `cms · apps/api/src/services/media-publish.ts:20`) passam a ser **contrato também do CI do site** (classificador). O contrato não muda de forma; o site passa a depender dele — qualquer mudança futura nos paths exige mudar o classificador **e** o `cms` no mesmo diff (docs-in-same-diff).

### 7.1 Fluxo do auto-merge (visão)

```text
CMS publish (conteúdo) → commitAndPushBranch (branch editorial/<tipo>-<slug>)
  → POST /repos/estudemarxismo/site/pulls  (app)
  → enablePullRequestAutoMerge(SQUASH)     (não-fatal)
  → PR: content-only + gitleaks + GATE 2 isento → checks verdes
  → GitHub mescla em squash → push na main
  → ci.yml (content-only) builda + artefato → workflow_run → deploy.yml (sem rebuild)
  → webhook pull_request.closed/merged → CMS: pr_open → published
```

### 7.2 Trabalho no `estudemarxismo/cms` — auto-merge (card separado no repo `cms`)

| Arquivo (cms) | Mudança | Teste |
| :--- | :--- | :--- |
| cms · apps/api/src/git/github-app.ts | novo método em `GitHubPublisherClient` (`:63-84`): `enableAutoMerge(prNumber: number, mergeMethod?: 'SQUASH'): Promise<{ enabled: boolean; reason?: string }>`. Implementação em `createGitHubAppClient` (`:239`): `GET /repos/{o}/{r}/pulls/{n}` → `node_id`; `POST {apiBase}/graphql` com `mutation EnableAutoMerge($pullRequestId: ID!, $mergeMethod: PullRequestMergeMethod!) { enablePullRequestAutoMerge(input: {pullRequestId: $pullRequestId, mergeMethod: $mergeMethod}) { pullRequest { number autoMergeRequest { enabledAt } } } }`; lê `errors[]` do corpo (GraphQL devolve 200 com erro); **não lança** para o chamador — devolve `{enabled:false, reason}` | cms · apps/api/tests/github-app.test.ts: corpo da mutation + `mergeMethod: SQUASH`; `errors[]` ⇒ `enabled:false` sem throw; HTTP 5xx/rede ⇒ `enabled:false`; `createPullRequest` sozinho **não** chama `/graphql` |
| cms · apps/api/src/routes/publish.ts | chamar `enableAutoMerge` **depois** de o bookkeeping do publish estar persistido (`commitPublishBookkeeping` → `null`, antes do `200`; o PR novo ou reutilizado já foi aberto por `createPullRequest` — num 409 `STALE_DRAFT` ou 500 não-stale o auto-merge não é armado), em `try/catch` próprio: sucesso → `logger.info`; falha → `logger.warn` e segue (não altera a resposta do publish nem o `prStatus`); chamar também quando o PR foi **reusado** (422, `github-app.ts:285-318`), porque o número devolvido é o do PR existente | teste do publish: chamado **1×** por publish de conteúdo; falha do `enableAutoMerge` **não** derruba o publish |
| cms · apps/api/src/services/media-publish.ts (`:20`) e `src/content-schemas.ts:559-566` | **sem mudança** — são a prova de que o PR do publish é content-only (`src/content/<tipo>/<idioma>/<slug>.<ext>` + `public/media/<sha256-12>.<ext>`) | teste de referência: caminhos gerados ∈ faixa de conteúdo do classificador |
| rotas `webmaster-*.ts` | **sem mudança e sem chamada** de `enableAutoMerge` — essas rotas abrem PR de `src/data/*.ts` (código), ex.: `cms · apps/api/src/routes/webmaster-navigation.ts:111` | teste: nenhuma rota webmaster chama `enableAutoMerge` |

- **Garantia de content-only:** o publish de conteúdo escreve **só** `resolveContentRelativePath(...)` (`src/content-schemas.ts:559-566`) e assets de `public/media/` (`cms · apps/api/src/services/media-publish.ts:20`); o mesmo cliente `createPullRequest` é usado pelas rotas webmaster para `src/data/*.ts` — por isso o método é **separado** e só o publish de conteúdo o chama.
- **Pré-requisito de implantação (bloqueante para o auto-merge funcionar):** `allow_auto_merge = true` nas settings do `estudemarxismo/site` (`@infra`/Maestro). Sem isso a mutation é recusada — não-fatal, o PR fica aberto (degradação graciosa).
- **Como desligar (rollback):** `allow_auto_merge=false` nas settings (imediato, sem deploy) e/ou `git revert` do PR do `cms`.
- **Observabilidade:** o publish já devolve `pr.url`; o log `warn` da falha do auto-merge é o sinal para o operador; o webhook (`cms · apps/api/src/routes/webhooks.ts:325-383`) segue marcando `published` no merge venha de quem vier (`mergedBy` gravado em `:381`).
- **Fora do escopo do `cms`:** UI de status do auto-merge, novo toggle/env (o kill-switch é o setting do repo), runbook cms · docs/runbooks/github-app.md (follow-up no card do `cms`).

## 8. Critérios de aceite (testes obrigatórios)

- [ ] **Classificador** — tests/unit/classify-scope.test.ts: `content`/`code` por extensão e prefixo; all-or-nothing; vazio ⇒ `code`; caps 300 (compare) e 3000 (pr-files); CRLF/`.\`; content.config.ts ⇒ `code`; `public/media/x.html` e `.svg` ⇒ `code`; exit 0 sempre (B4, B5, B6, B9, B18).
- [ ] **GATE 2** — tests/unit/gate2-content-exempt.test.ts (C1–C10): isenção content-only em `--mode enforce`; misto não isento (B8); docs-only inalterado (C5); rename de código → conteúdo não isenta (C7); content.config.ts não isenta (C6).
- [ ] **Invariantes de pipeline** — `tests/unit/infra-config.test.ts` (padrão já existente, `:90`) ou tests/unit/pipeline-conteudo.test.ts: `security.yml` tem job `scope` com checkout do base; `semgrep`/`trivy-fs` têm `needs: scope` e `if:` com `!cancelled()` e `content_only != 'true'`; `gitleaks` sem `if`; `preview.yml` tem `scope` e o guard de fork + não-content-only; `ci.yml` job `content` com `pull-requests: write`, `wrangler@4.174.0` e comentário `<!-- preview-url -->`; `upload-artifact` `dist-${{ github.sha }}` nos jobs `content`/`smoke` (main); `deploy.yml` com `actions: read`, `download-artifact` por `run-id`/`name: dist-…`, guarda `dist/index.html`, fallback com `if: steps.artifact.outcome != 'success'`; **nenhum** `on.pull_request.paths:` nos workflows (R6); `wrangler@4.174.0` nos três pontos (R13).
- [ ] **Sem regex duplicada** — `grep -R "src/content/" .github scripts | grep -v scripts/ci/classify-scope.mjs` vazio (R1).
- [ ] **Regressão do PR de código** — PR de código (ex.: 1 linha em `scripts/`) roda `quality`, `e2e` ×2, `lighthouse`, `semgrep`, `trivy-fs`, `gitleaks`, `preview.yml` e exige parecer no GATE 2 (V2).
- [ ] **Deploy por artefato** — `deploy.yml` na `main` content-only: step de download verde, step de build **pulado**, `wrangler deploy` igual; `workflow_dispatch` builda (V4–V6).
- [ ] **Auto-merge (cms)** — testes de cms · apps/api/tests/github-app.test.ts e do publish (§7.2) verdes no card do `cms`.
- [ ] **Docs** — `docs/runbooks/gate2-review-check.md` (isenção content-only + casos de teste + `if:`/skipped), `docs/DEPLOY.md` (§1 pipeline, §5 preview, novo §deploy por artefato, `allow_auto_merge`), `CHANGELOG.md` (`[Unreleased] → Changed`), linha do índice em `docs/specs/README.md`.
- [ ] **Lint de Markdown** — `npm run lint:md` (`npx -y markdownlint-cli2@0.24.2`, política pinada em `.markdownlint-cli2.jsonc`): 0 issues nas docs tocadas. Para medir **só as docs tocadas** use `npm run lint:md:file -- <arquivos>` (passa `--no-globs` pelo guard `scripts/lint-md-file.mjs`, que por **fail-closed** exige ≥1 alvo `.md` **existente** e **não-ignorado**: sem argumento, caminho inexistente, alvo não-`.md` ou diretório — que o CLI trata como Markdown —, ou alvo existente porém em `ignores` — total (`Linting: 0 files`) ou em chamada MISTA com algum alvo sobrevivente (o CLI linta menos arquivos que os alvos; ex.: `AGENTS.md README.md` ⇒ `Linting: 1 file`) — o guard sai 2, porque o CLI sozinho retornaria 0 lintando 0 arquivos, MENOS arquivos que os pedidos, ou arquivos não-Markdown — achados S10/S14/S17 do mesmo parecer); `npm run lint:md -- <arquivo>` **não** restringe o escopo — os argumentos posicionais somam-se ao `globs` (achados S1/S4 do parecer `docs/reviews/markdownlint-site-review.md`). *(Achado A7 — correção: a citação a `verify-spec-evidence.mjs` foi removida; o script não existe neste repositório nem no `cms`, então não há o que portar — DT-002. O passivo pré-existente do acervo de docs sob esta política e a instrumentação do gate no `ci.yml`/husky ficam na DT-001 — `docs/planning/dividas-tecnicas.md`.)*
- [ ] **A11y/Lighthouse:** `N/A — infraestrutura de CI/CD; nenhuma página do portal muda`.

### 8.1 Plano de verificação (prova de cada faixa)

| # | Cenário | Ação | Esperado |
| :--- | :--- | :--- | :--- |
| V1 | **1º PR de conteúdo assistido** (teste manual ponta a ponta) | a partir da `main`, criar branch com 1 `.mdx` novo em `src/content/textos/pt-br/` (frontmatter mínimo válido) e 1 imagem em `public/media/`; abrir PR para `main` | jobs: `Escopo do gate` → `content_only=true`; `Content-only (…)` verde com **comentário `<!-- preview-url -->`** e URL abrindo; `gitleaks` verde; `semgrep`/`trivy-fs`/`quality`/`e2e`/`lighthouse` **skipped**; `GATE 2 — parecer @sec` verde com "Isento — content-only"; `preview.yml` **não** roda; PR `MERGEABLE` sem rótulo manual |
| V2 | PR de código segue igual | branch com 1 linha em `scripts/` | suíte integral: `quality`, `e2e` ×2, `lighthouse`, `gitleaks`, `semgrep`, `trivy-fs`, `preview.yml`; GATE 2 vermelho sem parecer |
| V3 | docs-only inalterado | branch com só `docs/**` | GATE 2 verde "Isento — docs-only"; CI caminho de código (como hoje, docs não é content-only) |
| V4 | deploy por artefato | mergear o V1 (ou rodar `merge` de um content PR) | `ci.yml` (main) `content_only=true`; artefato `dist-<sha>` na run; `deploy.yml` baixa o artefato (step visível), **não** roda `npm ci`/build, `wrangler deploy`; rodapé do site com `vX.Y.Z · <sha> · data` e beacon de analytics presente (R16) |
| V5 | fallback e guarda | `workflow_dispatch` na `main` (sem artefato) e simular artefato inválido (ex.: baixar com `name: dist-0000…` — a run falha o download ⇒ build) | dispatch: builda e publica; artefato inválido: job falha sem publicar |
| V6 | auto-merge (após o card do `cms` + `allow_auto_merge=true`) | publish de 1 conteúdo pelo CMS para um rascunho de teste | PR aberto pelo app com auto-merge armado (`autoMergeRequest.enabledAt`), mesclado em squash sozinho quando os checks passam; webhook marca `published`. **Checar R7** (se o ruleset exigir aprovação extra, o PR não mescla → escalar ao PO) |
| V7 | rollback | `GATE2_MODE: report` em branch; `allow_auto_merge=false`; revert do PR no site | GATE 2 não bloqueia; PR de conteúdo para de auto-mergear; pipeline volta ao estado anterior |
| V8 | kill-switch | `ENABLE_CLOUDFLARE_DEPLOY=false` + push na `main` | `deploy.yml` skipped; CI roda normal |

### 8.2 Docs afetadas

| Documento | Mudança | Gate |
| :--- | :--- | :--- |
| `docs/runbooks/gate2-review-check.md` | §"O que o check verifica": nova isenção content-only (path-based) na lista (`:19-24`), casos de teste C1–C10, nota sobre `--no-renames` e sobre skipped/fail-closed | docs-only |
| `docs/DEPLOY.md` | §1 pipeline (artefato), §5 preview (único por `ci.yml` em content-only, `preview.yml` fora), nova seção "Deploy por artefato" (nome, retenção, fallback, guarda), `allow_auto_merge` em §3 | docs-only |
| `CHANGELOG.md` | linha em `[Unreleased] → Changed` (faixa de conteúdo no CI/CD) | docs-only |
| `docs/specs/README.md` | linha do índice (`pipeline-conteudo`, `draft`) | docs-only |
| `AGENTS.md` | **não tocar** (fora da allowlist docs-only → exigiria parecer) | — |

## 9. Premissas, ambiguidades e decisões abertas

| # | Tipo | Descrição | Decisão adotada / quem decide |
| :--- | :--- | :--- | :--- |
| P1 | Premissa | O PO disse "todos em `src/content/**` ou `public/media/**`"; esta spec **estreita** com allowlist de extensão (`src/content/**` ∈ {.md,.mdx,.json}; `public/media/**` ∈ mídia) | **Ratificada pelo PO no GATE 1 (25/12/2026)** — `@arq` (refinamento fail-safe; decisão 7 do PO) |
| P2 | Premissa | Archivos de conteúdo do publish do CMS são exatamente `src/content/<tipo>/<idioma>/<slug>.<mdx\|json>` + `public/media/<sha256-12>.<ext>` | verificado em `src/content-schemas.ts:559-566` e `cms · apps/api/src/services/media-publish.ts:20` |
| P3 | Premissa | PR misto (docs + conteúdo) não é isento — all-or-nothing | `@arq` — conservador; separar em dois PRs |
| P4 | Premissa | `estudemarxismo-cms[bot]` **não** entra em `BOT_AUTHORS` (isenção é por caminho) | `@arq` — evita isentar os PRs de `src/data/*.ts` do webmaster |
| P5 | Premissa | `security.yml` classifica também o push na `main` (compare, cap 300) — não só PR | `@arq` — coerente com o `ci.yml` (`ci.yml:137-149`) |
| P6 | Premissa | O artefato só é publicado nos caminhos `content` e `smoke` (que já buildam); caminho `full` ⇒ fallback build | `@arq` — simplicidade radical (sem build extra na `main`) |
| P7 | Premissa | `allow_auto_merge=false` hoje (`gh api repos/estudemarxismo/site`) ⇒ habilitar é passo de implantação de `@infra`/Maestro, não deste PR | §7.2 |
| P8 | Premissa | Sem env nova: kill-switch do auto-merge é o setting do repo; `CF_WEB_ANALYTICS_TOKEN` e os secrets Cloudflare já existem | §7 |
| D1 | Decidida (GATE 1) | R7 — `require_extra_approval_for_unattributed_changes: true` no ruleset `protege-main`: se o PR do app exigir aprovação extra, o auto-merge não fecha | **PO no GATE 1 (25/12/2026):** verificar no 1º PR assistido (V6); se o parâmetro bloquear o PR do app, **desligar** `require_extra_approval_for_unattributed_changes` no ruleset — decisão do PO registrada; **não** alterar o ruleset neste PR (fora de escopo; opções em §5.1 R7) |
| D2 | Decidida (GATE 1) | R3 — guard de build rejeitando HTML cru/`import` fora da allowlist de componentes em `src/content/**` (mitigação do MDX executável) | **PO no GATE 1 (25/12/2026):** aceito — card próprio para o guard (fora do diff desta feature) |
| D3 | Decidida (GATE 1) | R8 — estender `!cancelled() &&` aos `if:` de `quality`/`e2e`/`lighthouse` do `ci.yml` (fail-closed no caminho de código) | **PO no GATE 1 (25/12/2026):** adiado (DT) — não estender `!cancelled()` aos `if:` do caminho de código do `ci.yml` agora |
| D4 | Decidida (GATE 1) | Publicar o nome do artefato também no caminho `full` (upload no job `lighthouse`) quando o custo do fallback incomodar | **PO no GATE 1 (25/12/2026):** adiado (follow-up) — upload do artefato também no caminho `full` fica para follow-up (`DT-nn`) |

## 10. Histórico

| Data | Status | Evento | Ref |
| :--- | :--- | :--- | :--- |
| 25/12/2026 | draft | Spec criada pelo `@arq` (escopo aprovado pelo PO em `site#107`) | `t_9f056b95` |
| 25/12/2026 | aprovado | GATE 1 — PO aprovou a spec e as decisões D1–D4 (recomendações do @arq) | site#107 |

---

> **Errata (25/12/2026) — ordem do armamento do auto-merge (achado M1 do parecer do PR `estudemarxismo/cms#232`, card `t_d7c7f591`, commit `8185cd0`; ratificação do dono pendente).**
> A redação original de §7.2/R18 dizia "logo após criar/reusar o PR". A revisão independente provou que armar o auto-merge **antes** de `commitPublishBookkeeping` deixa, num erro não-stale (500), o PR aberto com auto-merge armado e **sem** linha em `publish_requests` — o webhook de merge não reconcilia (`publish_request_not_found`) e a linha **R** do STRIDE (§5) deixa de valer nesse caminho. O `cms` passa a chamar `enableAutoMerge` **depois** de o bookkeeping estar persistido (`commitPublishBookkeeping` → `null`) e antes do `200`, no mesmo call site (só o publish de conteúdo), ainda **não-fatal**: num 409 `STALE_DRAFT` ou 500 não-stale o auto-merge não é armado. A decisão do ADR-0020 não muda (método, call site, `SQUASH`, não-fatal, `allow_auto_merge` como kill-switch) — só o momento do armamento; a Errata equivalente está no `docs/adr/adr-0020-faixa-de-conteudo-no-ci-cd.md` (`estudemarxismo/cms`, PR #232).
