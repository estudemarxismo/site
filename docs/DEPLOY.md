# Deploy do Site — Modelo Oficial (GitHub Actions → Cloudflare Workers)

> **Fonte única da verdade do modelo de deploy do `estudemarxismo.com.br`.**
> Qualquer dúvida sobre como o site é publicado, promovido ou revertido deve ser resolvida aqui.
> Este documento substitui o modelo anterior de **Workers Builds** (deploy direto do Git pelo painel da Cloudflare), que foi **desconectado pelo dono**.

**Repositório:** `estudemarxismo/site`
**Hospedagem:** Cloudflare Workers (Static Assets), plano Free, projeto `estudemarxismo` (`wrangler.jsonc`).
**Data da decisão:** 16/12/2026 — *GitHub Actions é o modelo único de deploy* (ver ADR-0003).

---

## 1. Pipeline (fluxo oficial)

```text
push/merge em main
        │
        ▼
CI — "Qualidade, Segurança e Testes"  (.github/workflows/ci.yml)
        │  content-only: scope → content (astro check + build + preview) → upload-artifact dist-<sha>
        │  código:       scope → quality · e2e · lighthouse (build) · [dedup] smoke → upload-artifact dist-<sha>
        ▼
workflow_run (conclusion == 'success', branch == main)
        │
        ▼
Deploy — Cloudflare Workers (Static Assets)  (.github/workflows/deploy.yml)
        │  checkpoint ref = workflow_run.head_sha
        │  download-artifact dist-<head_sha> (run-id do CI) → guarda dist/index.html + dist/pagefind
        │  (sem artefato: fallback npm ci + build)
        ▼
npx --yes wrangler@4.174.0 deploy  →  produção
```

- O deploy **não** roda em paralelo com o CI: ele é disparado por
  `workflow_run` do workflow de CI, **e somente quando o CI conclui com `success`**
  (`github.event.workflow_run.conclusion == 'success'`).
- O checkout usa explicitamente `github.event.workflow_run.head_sha`, garantindo que
  exatamente o commit que passou no CI é o publicado (nunca o `main` mais recente, que
  pode ter avançado).
- **Faixa de conteúdo (content-only).** Mudanças que só tocam `src/content/**`
  (conteúdo editorial) ou `public/media/**` (mídia do CMS) rodam um pipeline
  reduzido: o job `content` faz `astro check` + build + **preview** (em PR) e o
  build da `main` publica o artefato. A definição é única e vive em
  [`scripts/ci/classify-scope.mjs`](../scripts/ci/classify-scope.mjs) (spec
  [`pipeline-conteudo`](./specs/pipeline-conteudo.md)); PR de código segue a suíte
  integral.
- **Deploy por artefato.** Na `main`, o job que **já builda** (`content` no
  caminho content-only; `smoke` no dedup squash) publica `dist-<github.sha>` como
  artefato (retenção 7 dias); o `deploy.yml` baixa o artefato do **mesmo**
  `head_sha`/`run-id` e roda `wrangler deploy` **sem rebuild** (ver §"Deploy por
  artefato").
- **Versionamento de ações:** todas as `uses:` do workflow estão pinadas por SHA de commit
  (`actions/checkout@… v7.0.1`, `actions/setup-node@… v7.2.0`).
- **Wrangler pinado por versão exata:** `npx --yes wrangler@4.174.0 deploy`. A política do
  site ([`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)) exige **pin exato** —
  não usar a faixa `@4` nem `latest`, que poderiam introduzir uma minor/patch não auditada
  entre um deploy e outro.

### 1.1 Deploy por artefato (content-only / dedup na `main`)

Na `main`, o job do CI que **já buildou** publica o `dist/` como artefato e o
`deploy.yml` o consome — **1 build por publicação** (antes: build no CI + rebuild no
deploy).

| Etapa | Detalhe |
| :--- | :--- |
| Quem publica | `ci.yml` · job `content` (content-only) ou `smoke` (dedup squash) — mutuamente exclusivos ⇒ **um** artefato por run |
| Nome / retenção | `dist-${{ github.sha }}` · `path: dist` · `retention-days: 7` · `if-no-files-found: error` |
| Envs do build | `PUBLIC_CF_WEB_ANALYTICS_TOKEN`, `PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA`, `PUBLIC_BUILT_AT` (mesmos do deploy — §3.1) |
| Download | `deploy.yml` · `actions/download-artifact` com `run-id` do CI e `name: dist-<head_sha>` ⇒ só baixa o build daquele commit |
| Guarda de integridade | com o artefato baixado: `dist/index.html` não vazio **e** `dist/pagefind/` presentes; falha ⇒ o deploy **não** publica |
| Fallback | artefato ausente/expirado (retenção 7 dias) ou `workflow_dispatch` ⇒ `npm ci` + build (comportamento anterior) |
| Caminho `full` na `main` | não publica artefato (não há build único: `e2e` ×2 e `lighthouse` buildam cada um) ⇒ o deploy builda |

- O kill-switch `ENABLE_CLOUDFLARE_DEPLOY` (§2) gateia o job inteiro — inclusive o download.
- Rollback: reverter o `deploy.yml` + os uploads faz o deploy voltar a buildar sempre.

---

## 2. Kill-switch e deploy manual

### Kill-switch global

O job de deploy só executa se a variável de repositório **`ENABLE_CLOUDFLARE_DEPLOY`** for
a string **`true`**:

```yaml
if: ${{ vars.ENABLE_CLOUDFLARE_DEPLOY == 'true' && (...) }}
```

- Para **congelar** todos os deploys automáticos (ex.: durante uma revisão editorial ou um
  incidente), altere a variable para qualquer valor diferente de `true` (ex.: `false`).
  Os pushes em `main` continuam rodando o CI normalmente; apenas a publicação fica suspensa.
- Para **reabilitar**, volte `ENABLE_CLOUDFLARE_DEPLOY` para `true`.

### Deploy manual (`workflow_dispatch`)

O workflow também aceita disparo manual:

1. GitHub → **Actions** → workflow **“Deploy — Cloudflare Workers (Static Assets)”** → **Run workflow**.
2. Selecione a branch `main` e execute.

O disparo manual **ignora** o gate de CI (não há `workflow_run` associado) mas **respeita** o
kill-switch (`ENABLE_CLOUDFLARE_DEPLOY` precisa continuar `true`). Use-o para republicar um
commit já validado ou para o primeiro deploy de um ambiente recém-configurado.

---

## 3. Secrets e Variables necessários

Configurar em **GitHub → Settings → Secrets and variables → Actions**.

| Tipo | Nome | Papel |
| :--- | :--- | :--- |
| **Secret** | `CLOUDFLARE_API_TOKEN` | Token da API Cloudflare usado pelo Wrangler. Permissões mínimas: `Account: Workers Scripts: Edit` e `Zone: Workers Routes: Edit`. |
| **Secret** | `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare que hospeda o Worker `estudemarxismo`. |
| **Variable** | `ENABLE_CLOUDFLARE_DEPLOY` | Kill-switch: `true` habilita o deploy. |
| **Variable** | `CF_WEB_ANALYTICS_TOKEN` | Beacon Token do Cloudflare Web Analytics. Injetado no build como `PUBLIC_CF_WEB_ANALYTICS_TOKEN` ([`BaseLayout.astro`](../src/layouts/BaseLayout.astro)). Sem cookies / LGPD. |

> Secrets nunca são impressos em log; o Wrangler os lê das variáveis de ambiente do step
> (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`).

### 3.1 Metadados de build — versão no rodapé (`PUBLIC_APP_VERSION` / `PUBLIC_COMMIT_SHA` / `PUBLIC_BUILT_AT`)

O rodapé do site exibe a **versão em produção** (`v0.2.0 · 8c11ce3 · 18/12/2026 15:34`) de forma
**discreta e zero-custo**: como o site é **estático**, os valores são injetados em **build time** e
chegam pré-renderizados ao HTML — **nenhuma requisição é feita em runtime**.

As três variáveis **não são configuradas como secrets/variables do repositório** — são **derivadas no
próprio workflow** (`.github/workflows/deploy.yml`, step *"Compute build metadata"*) e passadas ao
step de build:

| Variável (pública, `import.meta.env`) | Origem | Exemplo |
| :--- | :--- | :--- |
| `PUBLIC_APP_VERSION` | `node -p "require('./package.json').version"` | `0.2.0` |
| `PUBLIC_COMMIT_SHA` | `github.event.workflow_run.head_sha` (7 primeiros) | `8c11ce3` |
| `PUBLIC_BUILT_AT` | `date -u +%Y-%m-%dT%H:%M:%SZ` no momento do build | `2026-12-16T18:34:00Z` |

- Consumo no código: [`src/lib/app-version.ts`](../src/lib/app-version.ts) (`getAppVersion(import.meta.env)`)
  → renderizado por [`src/components/SiteFooter.astro`](../src/components/SiteFooter.astro).
- Rótulo curto em pt-BR (`America/Sao_Paulo`); o atributo `title` carrega o ISO completo; quando há
  SHA real, o rótulo vira link para o **commit** publicado (`…/commit/<sha>`).
- **Fallbacks em dev/ausência de env:** `dev` / `local` / timestamp atual (sem link). Por isso o
  build local e o preview **não dependem de nenhum secret** para compilar.
- Testes: [`tests/unit/app-version.test.ts`](../tests/unit/app-version.test.ts) (valores, formato,
  normalização de SHA/data e fallbacks).

> Para alterar a versão publicada, basta atualizar `version` em `package.json` e publicar em `main` —
> o próximo deploy lê o novo valor automaticamente.

### 3.2 Setting de repositório — auto-merge do PR de conteúdo

O PR de conteúdo publicado pelo CMS (`estudemarxismo-cms[bot]`) é mesclado em
**squash automaticamente** quando os checks passam. Para isso o app do CMS arma o
auto-merge (`enablePullRequestAutoMerge`, GraphQL) logo após abrir/reusar o PR, e o
GitHub só o aceita se o setting do repositório estiver habilitado:

| Setting | Onde | Valor | Papel |
| :--- | :--- | :--- | :--- |
| **Allow auto-merge** (`allow_auto_merge`) | GitHub → Settings → General → Pull Requests | `true` | habilita o merge automático armado pelo app |

- É o **kill-switch** do auto-merge: com `false` a mutation é recusada — o publish
  **não** falha (degradação graciosa) e o PR fica aberto para merge manual. Ver
  [`pipeline-conteudo`](./specs/pipeline-conteudo.md) §7.2.
- Sem ele o restante da faixa de conteúdo funciona normalmente (o PR só não mescla
  sozinho).

---

## 4. Rollback

Se um deploy em produção apresentar regressão, reverta para a versão anterior:

**Opção A — CLI (Wrangler, mesmo pin do deploy):**

```bash
# autentique-se localmente uma vez (abre o navegador)
npx --yes wrangler@4.174.0 login

# liste as versões publicadas e faça rollback para a imediatamente anterior
npx --yes wrangler@4.174.0 versions list
npx --yes wrangler@4.174.0 rollback
```

> `wrangler rollback` sem argumentos volta para a **versão imediatamente anterior** da Worker.
> O deploy é atômico, portanto o rollback é instantâneo e não depende de novo build.

**Opção B — Dashboard Cloudflare:**
**Workers & Pages → `estudemarxismo` → Deployments / Versions** → selecione a versão estável
anterior → **Rollback**.

Após o rollback, **corrija a causa no `main`**: o próximo push (com CI verde) republica
automaticamente a versão corrigida.

---

## 5. Previews de Pull Request — **implementados** (via GitHub Actions)

Status atual: **implementados** por `.github/workflows/preview.yml` (PR de código)
e pelo job `content` do `.github/workflows/ci.yml` (PR content-only).

### Preview único por PR (content-only × código)

Cada PR gera **um** preview, por **um** dos dois caminhos (nunca os dois):

| PR | Quem gera o preview | `preview.yml` |
| :--- | :--- | :--- |
| **content-only** (`src/content/**` + `public/media/**`) | job `content` do `ci.yml` (o mesmo job que faz `astro check` + build) | **não roda** (job `preview` pulado pelo job `scope`) |
| **código** | `preview.yml` (job `preview`) | roda |

- Nos dois casos o upload é `npx --yes wrangler@4.174.0 versions upload` e o
  comentário no PR leva o marcador `<!-- preview-url -->` — **um** comentário por
  PR, atualizado no lugar (o `preview.yml` e o `ci.yml` escrevem no mesmo marcador).
- O `preview.yml` ganhou um job `scope` (checkout do **ref base** + classificador
  único) que pula o job `preview` quando o change-set é content-only. É o rollback
  natural: remover esse `scope`/guard restaura o comportamento anterior.
- A definição de "content-only" é única
  ([`scripts/ci/classify-scope.mjs`](../scripts/ci/classify-scope.mjs)) e também
  isenta o PR no GATE 2 (ver [`gate2-review-check.md`](./runbooks/gate2-review-check.md)).

### Como o preview é gerado

- O modelo anterior (**Workers Builds**) gerava *Preview URLs* por branch/PR automaticamente.
  Como o Workers Builds foi **desconectado pelo dono**, a geração de preview foi reimplementada
  no pipeline de GitHub Actions (decisão do dono, 16/12/2026 — registrada na ADR-0003, CMS:
  `docs/adr/adr-0003-modelo-deploy-github-actions.md`).
- O workflow `.github/workflows/preview.yml` roda em eventos `pull_request`
  (`opened · synchronize · reopened`) com **base `main`**:

```text
PR aberto/sincronizado → main
        │
        ▼
Preview — Cloudflare Workers (Static Assets)  (.github/workflows/preview.yml)
        │  (checkout · setup-node · npm ci · build)
        ▼
npx --yes wrangler@4.174.0 versions upload  →  versão NÃO promovida a produção
        │  captura "Version Preview URL"
        ▼
comentário no PR com a URL (marcador <!-- preview-url -->)
```

- **`wrangler versions upload`** carrega uma **nova versão** do Worker **sem promover a
  produção** — a URL de preview aponta para essa versão e é o que o revisor abre.
- A **URL de preview é comentada automaticamente no PR** via `gh` (`GITHUB_TOKEN`). O
  comentário carrega o marcador `<!-- preview-url -->` e é **atualizado no lugar** a cada novo
  push (`synchronize`), evitando duplicação de comentários.
- **Guard anti-fork:** o job só executa quando
  `github.event.pull_request.head.repo.full_name == github.repository`. Secrets
  (`CLOUDFLARE_*`) **não são expostos a PRs de forks**, portanto previews de fork são pulados
  por segurança (o CI continua rodando normalmente nesse caso).
- **Concorrência:** `group: preview-pr-<nº do PR>` com `cancel-in-progress: true` — um novo
  push no mesmo PR cancela a run de preview anterior, publicando só a versão mais recente.
- Pin exato do `wrangler@4.174.0` (mesma política de pin do deploy de produção, §1).
- O **preview não substitui o CI**: o PR continua executando `ci.yml` (e2e + Lighthouse) em
  paralelo. A revisão combina leitura do código, CI verde e a URL de preview.

### Classificação de segurança: **link "unlisted", não "secreto"**

O preview **não é protegido por credencial**: quem tem a URL abre o site, **sem login** (medido
em 16/12/2026 — a URL de versão responde `200 OK` sem autenticação). A única barreira é a **não
divulgação** do endereço: ele aparece no comentário automático do PR do repositório **privado**
`estudemarxismo/site` e nos **e-mails de notificação** que o GitHub dispara para quem já tem acesso
ao repositório. Isso classifica o preview como **link *unlisted*** — segurança por obscuridade,
**não** por autenticação.

| O preview **é** | O preview **não é** |
| :--- | :--- |
| Ambiente de **layout e QA** — renderização real do build daquele PR | Área autenticada / protegida por login |
| Acessível a **quem tem a URL** (time, e-mails de notificação, quem receber o link) | Conteúdo "secreto" — qualquer portador da URL abre |
| Não indexável (ver *Mitigações presentes*) | Publicação — nada do preview é promovido a produção |

**Regra de ouro:** links de preview **não saem de canais internos** — comentário de PR, e-mail de
notificação do GitHub e chat privado do time. **Não** repassar a terceiros, clientes, grupos
públicos ou redes sociais, e **não** citar a URL em issue/comentário de repositório público.

### Mitigações presentes

- **`noindex` automático da Cloudflare:** as URLs de versão
  (`<hash>-estudemarxismo.pspontes.workers.dev`) recebem `X-Robots-Tag: noindex` da própria
  Cloudflare, portanto **não são indexáveis** por buscadores mesmo que o link escape.
  (Verificado em 16/12/2026: `curl -sI` na URL de versão devolve `200` **com**
  `X-Robots-Tag: noindex`.)
- **Repositório privado:** a URL só é publicada no comentário automático do PR — e nos e-mails de
  notificação derivados dele —, nunca em canal público.
- **Sem promoção a produção:** `wrangler versions upload` cria uma versão **não promovida**;
  um preview quebrado ou desatualizado não afeta o site público (§1).
- **Guard anti-fork:** PRs de forks não geram preview, evitando publicar build de código não
  confiável.

**Limite conhecido — versões acumulam e URLs ficam vivas:** cada upload deixa uma versão
persistente no Workers, e a URL de uma versão **continua respondendo `200` até a versão ser
apagada** — a limpeza é **manual** (dashboard Cloudflare → Workers & Pages → `estudemarxismo` →
Deployments / Versions). O `cancel-in-progress` só cancela runs em andamento, **não** apaga versões
já enviadas: previews antigos permanecem acessíveis por link depois do merge ou do fechamento do PR.

### Regra editorial — conteúdo **não publicado**

PRs abertos pelo fluxo editorial do CMS carregam **rascunhos ainda não publicados**. Enquanto o PR
está aberto, o preview **expõe o draft inteiro por link**. Portanto:

- Trate todo preview com conteúdo não publicado como **confidencial-de-time** — a classificação
  *unlisted* vale com peso máximo aqui.
- A **revisão editorial do conteúdo** (direitos autorais, fidelidade ao original, adequação) é feita
  por **revisor autenticado dentro do fluxo do CMS** — **não** pelo preview. O preview serve para
  **layout, navegação e QA visual**, não como canal de aprovação editorial.
- Ao decidir sobre um rascunho sensível, lembre que o link já pode ter circulado em e-mails de
  notificação — fechar o PR **não** invalida as URLs de versão já publicadas.

### Domínio `workers.dev` de produção (risco ~0)

Além do domínio próprio, a produção também responde em
`https://estudemarxismo.pspontes.workers.dev` (verificado em 16/12/2026: `200 OK` sem
autenticação). **Não é vazamento:** o conteúdo servido ali é o **site público**, com `canonical`
apontando para `estudemarxismo.com.br` — nada de rascunho, sem impacto de SEO relevante. O risco é
**~0**; o alias existe porque é o mesmo subdomínio `workers.dev` usado pelas URLs de versão dos
previews.

### Estado futuro — previews protegidos por **Cloudflare Access**

Planejado na issue do PM
[`estudemarxismo/site#50`](https://github.com/estudemarxismo/site/issues/50) —
*"[Security] Previews de PR acessíveis por link público — conteúdo em rascunho exposto; proteger
com Cloudflare Access"*:

- previews passam a ser servidos em **`*.preview.estudemarxismo.com.br`** e protegidos por
  **Cloudflare Access** (login obrigatório, o mesmo modelo Zero Trust já usado no painel do CMS);
- o subdomínio **`workers.dev` não suporta Cloudflare Access** — por isso é necessário um domínio
  próprio para os previews **antes** de aplicar a proteção.

**Até a issue ser concluída, valem a classificação *unlisted* e as regras editoriais acima.**

---

## 6. Performance no CI — Lighthouse (mobile, throttled)

O step **Lighthouse CI** do `ci.yml` roda `npx --yes @lhci/cli@0.15.x autorun` contra o build
estático servido por [`scripts/serve-dist.mjs`](../scripts/serve-dist.mjs) (porta `4322`), seguindo
[`lighthouserc.json`](../lighthouserc.json).

> **Paridade dev↔edge — o harness aplica o `_headers`.** Desde a correção do P0 da busca,
> [`scripts/serve-dist.mjs`](../scripts/serve-dist.mjs) faz o **parse do formato Cloudflare
> `_headers`** (blocos `/*` e por-path) e injeta os headers (`Content-Security-Policy`,
> `X-Frame-Options`, `Cache-Control` imutável de `/_astro/*` etc.) em **todas** as respostas do
> build local. Ou seja, os E2E/PWA e o Lighthouse rodam sob a **CSP real de produção** — não mais
> num ambiente sem headers. O `astro preview` **não** aplica `_headers`; use sempre o harness
> (`npm run test:e2e`, que sobe o `serve-dist` via `playwright.config.ts`) quando o comportamento
> depender de CSP/cache. Aplicação **aditiva**: overrides de fixture (ex.: `/audio/*` de teste) e
> os headers do próprio handler continuam funcionando; as seções específicas posteriores do
> `_headers` sobrescrevem as anteriores. A paridade é coberta por
> [`tests/e2e/search-csp.spec.ts`](../tests/e2e/search-csp.spec.ts), que asserta o header servido
> e a busca Pagefind real sob CSP.

**Perfil de medição (desde a Fase 5.6 / issue `#40`):**

- **`formFactor: mobile`** + **`throttlingMethod: simulate`** — Lighthouse mobile real (CPU 4× e
  rede *slow-4G* simulada: ~1,6 Mbps, 150 ms de RTT), no lugar do preset `desktop` anterior.
- **`numberOfRuns: 3`** por URL — as assertions avaliam a **mediana** das 3 execuções (reduz ruído).
  Custo do step ≈ 3,5–4 min para 4 URLs (folga dentro do `timeout-minutes` do job).
- Sem dependência nova: o `@lhci/cli` continua `0.15.x` (Lighthouse 12.6.1 embutido).

**URLs auditadas:** home `/`, artigo de estudo `/estudo/o-capital-a-mercadoria/`, listagem
`/analises/` e `/glossario/`.

> **Busca:** não existe rota dedicada `/busca` — a busca é o `SearchModal`, ilha de `BaseLayout`
> presente em todas as páginas. Por isso não há URL de busca no LHCI (ver issue `#40`).

**Thresholds por URL** (`assertMatrix`, mediana de 3 runs), calibrados sobre o **baseline real
medido** com margem de ~10–20% — **não afrouxar sem novo baseline documentado**:

| URL | Performance (min) | Acessibilidade (min) | LCP (ms, max) | CLS (max) | TBT (ms, max) |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `/` (home) | 0,75 | 0,98 | 5 500 | 0,20 | 200 |
| `/estudo/o-capital-a-mercadoria/` | 0,65 | 0,98 | 7 000 | 0,20 | 200 |
| `/analises/` | 0,75 | 0,98 | 5 000 | 0,20 | 200 |
| `/glossario/` | 0,75 | 0,98 | 5 500 | 0,20 | 200 |

> **Ratificação do PO (16/12/2026, Opção C).** O **alvo** de produto é `LCP ≤ 4 500 ms`,
> `CLS ≤ 0,20` e `Performance ≥ 0,75`. Onde o **baseline mobile já é pior** que o alvo
> (`LCP` da home/artigo/glossário e `Performance` do artigo), a linha acima vale o **piso de
> regressão** (baseline medido + margem ≈ 10–20%) — o gate atual **impede piorar**, não exige
> melhorar. **Apertar esses números até o alvo é escopo da `#47` (Fase 6).**

**Baseline mobile medido** (mediana de 3 runs, 16/12/2026 — ambiente local, `serve-dist`):

| URL | Performance | LCP (ms) | CLS | TBT (ms) |
| :-- | :-- | :-- | :-- | :-- |
| `/` | 0,77 | ~4 975 | 0,002 | 0 |
| `/estudo/o-capital-a-mercadoria/` | 0,69 | ~6 030 | 0,005 | 0 |
| `/analises/` | 0,77 | ~3 910 | 0,198 | 0 |
| `/glossario/` | 0,77 | ~4 670 | 0,030 | 0 |

> A **mediana** de 3 runs é estável; a **1ª run de uma sessão** costuma sair pior (cold start da
> máquina — já observado LCP de ~7,2 s na home e ~7,5 s no artigo). Como o LHCI asserta a mediana,
> um outlier em 1 de 3 runs não derruba o gate.

**Re-baseline do LCP de `/analises/` nos runners do GitHub (21/12/2026 — card `t_cbc0162c`).** O
baseline acima foi medido **localmente** (16/12/2026). Nos runners do GitHub o piso de `/analises/`
subiu para **~4 505 ms** — acima do limite de `4 500 ms` que valia desde a `#40` — e o check
obrigatório `Lighthouse CI (mobile)` passou a reprovar **qualquer** PR de código, inclusive PRs que
não tocam a página (ex.: `site#87`, run `50738997712`, attempts 1 e 2, jobs `156569690402` e
`156571375045`). A página e os assets são **idênticos** à `main` (o review `@sec` comparou os
`dist/` de base e head: `_astro/*` 63/63 com `sha256` igual; só `linha-do-tempo/index.html` difere),
ou seja, **não é regressão de PR** — é o baseline real do runner.

Medições do runner (mediana de 3 runs por attempt, `maxNumericValue` assertado):

| Attempt | Amostras de LCP de `/analises/` (ms) | Mediana (ms) |
| :-- | :-- | :-- |
| 1 (job `156569690402`) | 4508,3813 · 4505,5029 · 4506,0416 | **4 505,5029** |
| 2 (job `156571375045`) | 4505,3875 · 4505,3030 · 4506,5651 | **4 505,3030** |

Decisão: **limite de `/analises/` de `4 500` → `5 000 ms`** (baseline do runner + ~11 %, dentro da
regra de calibração “baseline medido + margem ≈ 10–20 %” e alinhado à margem da home, ~4 975 →
5 500). A página é uma listagem análoga a `/glossario/` (mesmos thresholds de Performance/A11y); o
`4 500 ms` era o **alvo de produto** mantido só porque o baseline local (~3 910 ms) era **melhor**
que o alvo — com o baseline do runner acima do alvo, a linha passa a valer o **piso de regressão**,
como as demais. O `numberOfRuns` (3) e o `throttling` (`simulate`) **não** foram alterados: a
variância entre amostras é de ~±3 ms (o problema é *bias* do ambiente, não ruído), então mexer na
medição não resolveria o falso-vermelho. Apertar `/analises/` de volta até o alvo do PRD segue como
escopo da `#47` (Fase 6).

- **TBT ≤ 200 ms** é o limite "bom" do Core Web Vitals (baseline medido ≈ 0–16 ms).
- **INP:** o Lighthouse 12.6.1 (via `@lhci/cli@0.15.x`) **ainda não expõe o INP como métrica
  assertável** (só o *insight* experimental `interaction-to-next-paint-insight`); o gate usa
  **TBT** como proxy de bloqueio de main-thread e o INP fica como **lab futuro** (`#47`).
- ⚠️ **O baseline mobile fica acima dos budgets do PRD** (LCP < 2,0 s, CLS < 0,05, INP < 100 ms —
  [`PRD_PRODUTO.md`](./PRD_PRODUTO.md) §4). Os thresholds atuais são um **piso de regressão**
  (o CI passa a detectar piora real em mobile), **não** o alvo de produto. Fechar a lacuna
  (imagens avif/webp com dimensões, budgets de CWV, correção do shift de `/analises/`) é o escopo
  da **`#47` (Fase 6)**, que deve **apertar** estes números.
  - **Consumo de imagens avif/webp** (issue `#47`, parte *site*): implementado em
    [`docs/ARQUITETURA_IMAGENS.md`](./ARQUITETURA_IMAGENS.md) — componente
    [`ContentImage.astro`](../src/components/mdx/ContentImage.astro) emite `<picture>`
    (avif → webp → original) com dimensões explícitas e degrada para `<img>`. Este
    `lighthouserc.json` **não** é alterado por essa frente (os budgets LCP/CLS/TBT/a11y
    seguem como a **fonte única**, definidos na `#40`).

**Como rodar localmente:**

```bash
npm run build                          # gera dist/ + índice Pagefind
npx --yes @lhci/cli@0.15.x autorun     # sobe serve-dist (4322), roda 3× por URL e valida
```

> Para depurar um step vermelho, abra `./.lighthouseci/*.report.html` (ignorado pelo git) — o
> relatório aponta a métrica que furou e os elementos de LCP / *layout shift*.

---

## 7. PWA Offline — Service Worker e cache de áudio

O Service Worker `public/sw.js` (clássico, **sem dependência nova** — nenhum Workbox) é registrado
por `BaseLayout.astro` com escopo `/`. Ele mantém três caches, versionados por `CACHE_VERSION`
(atualmente `v4`); ao ativar, caches de versões anteriores são descartados:

| Cache | Escopo | Estratégia |
| :-- | :-- | :-- |
| `estudemarxismo-pages-v4` | HTML de rotas visitadas + `/offline/` | *stale-while-revalidate* com fallback editorial `/offline/` |
| `estudemarxismo-assets-v4` | `/_astro/*`, `/fonts/*`, `/brand/*`, `/icons/*`, `/pagefind/*`, `favicon.svg`, `manifest.webmanifest` | *cache-first* (assets imutáveis) |
| `estudemarxismo-audio-v4` | `/audio/*` (episódios MP3/Opus **opcionais**) | *cache-first* com orçamento (LRU) + suporte a `Range` |
| *(nenhum)* | `/manutencao` (e subrotas) | **network-only** — nunca lida nem gravada no cache |

### 7.1 Rotas sensíveis a estado em runtime (`/manutencao`) — regra permanente

`/manutencao` é uma página **estática** cujo conteúdo decide, no cliente, se o visitante deve
voltar para `/` (gate em [`src/lib/maintenance-gate.ts`](../src/lib/maintenance-gate.ts), ver
[`DEPLOY_CLOUDFLARE.md` §3.1](./DEPLOY_CLOUDFLARE.md)). Se o Service Worker — ou qualquer cache
intermediário — devolvesse uma cópia antiga da página, o visitante ficaria preso numa tela de
manutenção já desligada; foi exatamente o bug relatado pelo dono em **18/12/2026** (o
redirecionamento só acontecia com `Ctrl+Shift+R`, porque só o hard reload contornava o SW).

Regra: **rota sensível a estado em runtime nunca é cacheada**, em nenhuma camada:

| Camada | Como |
| :-- | :-- |
| Service Worker | `RUNTIME_STATE_ROUTE_RE` em `public/sw.js` ⇒ *network-only* (`fetch(..., { cache: 'no-store' })`), nunca `cache.put`; sem rede, entrega `/offline/` (jamais a cópia velha). O `activate` ainda purga cópias legadas. |
| HTTP / edge | `public/_headers` ⇒ `/manutencao` e `/manutencao/*` com `Cache-Control: no-store`. |
| Bump de versão | `CACHE_VERSION` foi de `v3` → `v4`: caches antigos (que continham a página sem gate) são descartados no `activate`. |
| Renderização | `src/pages/manutencao.astro` arma `data-maintenance-gate="pending"` (script inline no `<head>` + CSS) e só libera a pintura quando o gate decide — sem *flash* da tela de manutenção para quem já deveria estar na raiz. |

**Ao adicionar uma nova rota desse tipo**, repita os quatro passos: inclua o caminho em
`RUNTIME_STATE_ROUTE_RE` (`public/sw.js`), adicione o par de regras `no-store` em
`public/_headers`, bump `CACHE_VERSION` e cubra com teste
(`tests/unit/service-worker-maintenance.test.ts`, `tests/e2e/manutencao-redirect.spec.ts`).

**Transição de quem já tem o SW antigo instalado:** o novo `sw.js` chama `skipWaiting()` +
`clients.claim()`, então assume o controle no primeiro carregamento após o deploy e o `activate`
descarta os caches `v3` inteiros (com a página de manutenção sem gate que estivesse lá). O pior
caso residual é o visitante que cai em `/manutencao/` *exatamente* durante essa primeira
navegação, ainda atendida pelo SW antigo — o próximo carregamento já usa a versão nova (a rota
deixou de ser cacheável, então não volta a acontecer).

**Cache de áudio (`/audio/*`) — limites explícitos e LRU:**

- **Orçamento:** no máximo **10 arquivos** e **50 MB** no total (`AUDIO_MAX_ENTRIES` /
  `AUDIO_MAX_BYTES` em `public/sw.js`). Ao estourar qualquer limite, os episódios menos
  recentemente usados são descartados (índice LRU em `AUDIO_INDEX_KEY`, dentro do próprio cache).
  Arquivos maiores que o orçamento inteiro (> 50 MB) não são guardados.
- **`Range` (streaming/seek de MP3):** o download de preenchimento é sempre feito **sem** `Range`
  (para armazenar o arquivo completo); requisições com `Range` são respondidas como **`206 Partial
  Content`** fatiando o corpo em memória (`Content-Range`, `Accept-Ranges: bytes`), com `416` para
  intervalos insatisfazíveis. Sem rede e sem cache, o SW responde `503` gracioso.
- **HTTP:** `public/_headers` adiciona `/audio/* → Cache-Control: public, max-age=604800` (7 dias;
  os arquivos não são *content-hashed*, por isso não usamos `immutable`).

**MP3 opcional:** o player (`AudioReaderPlayer`) funciona **com e sem** áudio no build — sem
`audio_url` no frontmatter, cai na leitura em voz alta (Web Speech API); com `audio_url`, usa o
player nativo. Se o arquivo gravado estiver ausente/indisponível, exibe um aviso acessível
(`audio-recorded-error`) sugerindo a Voz do navegador, sem quebrar a página.

**Prova offline:** `tests/e2e/pwa-audio-offline.spec.ts` (Playwright) carrega um fixture MP3 pequeno
(`tests/fixtures/public/audio/fixture-silence.mp3`, servido só no harness por
`scripts/serve-dist.mjs` — overlay que nunca entra no `dist/` de produção), confirma o cache do SW
e, com `context.setOffline(true)`, reproduz o arquivo **e** o `Range` (206) a partir do cache,
além de `<audio>` carregando metadados sem rede.

```bash
npm run build          # copia public/sw.js para dist/
npm run test:e2e -- tests/e2e/pwa-audio-offline.spec.ts
```

---

## 8. Troubleshooting

| Sintoma | Causa provável | Ação |
| :--- | :--- | :--- |
| Deploy **não dispara** após merge em `main` | CI não concluiu com `success`, ou kill-switch desligado | Verifique a run do CI na aba Actions; confirme `ENABLE_CLOUDFLARE_DEPLOY = true`. |
| Run de deploy **falhou** no build | Erro de build/teste isolado | Corrija e **re-execute** a run (**Re-run failed jobs**) ou faça novo push; o `workflow_run` reavalia o CI. |
| `Authentication error` / `401` do Wrangler | `CLOUDFLARE_API_TOKEN` expirado ou sem permissão | **Rotacione o secret** `CLOUDFLARE_API_TOKEN` (Cloudflare → My Profile → API Tokens) e re-execute a run. |
| `Account not found` | `CLOUDFLARE_ACCOUNT_ID` incorreto | Revise o secret com o Account ID real da conta Cloudflare. |
| Site publica versão antiga | Cache/CDN | Confirme o SHA no log do step de checkout; aguarde propagação do CDN; valide com `curl -sI https://estudemarxismo.com.br`. |
| Rollback não surte efeito visível | Cache de edge | Verifique via **Workers → Versions** qual versão está ativa; a mudança é imediata na origem. |
| **Busca morta** — console acusa `Failed to load the Pagefind WASM: CompileError: WebAssembly.instantiate(): violates CSP` | CSP de `public/_headers` sem `'wasm-unsafe-eval'` no `script-src` | O Pagefind 1.6 compila o índice como **WebAssembly**; a diretiva `script-src` precisa liberar `'wasm-unsafe-eval'`. Confirme o header servido com `curl -sI https://estudemarxismo.com.br \| grep -i content-security` e o valor em [`public/_headers`](../public/_headers). |

### 8.1 CSP e o WASM do Pagefind — por que `'wasm-unsafe-eval'` (e **não** `'unsafe-eval'`)

A busca do site é o **Pagefind 1.6**, que **compila o índice de busca como WebAssembly**
(`WebAssembly.instantiate`). Compilar WASM a partir de bytes é classificado pela CSP como uma
forma de *eval*: sem a palavra-chave **`'wasm-unsafe-eval'`** no `script-src`, o navegador barra a
compilação e a busca morre em produção (bug reproduzido em 17/12/2026 — índice OK, 31 páginas).

- **`'wasm-unsafe-eval'`** libera **apenas** a compilação de WebAssembly — é a exceção mínima
  necessária. Já é suportada por todos os navegadores evergreen (Chrome/Edge 97+, Firefox 102+,
  Safari 16.4+) e é a forma recomendada pela spec CSP3.
- **`'unsafe-eval'`** libera `eval()`/`new Function()` arbitrários em JavaScript — **vetor clássico
  de XSS** — e **não** é necessário aqui. **Nunca** trocar `'wasm-unsafe-eval'` por `'unsafe-eval'`.
- O restante da CSP (`default-src`, `style-src`, `frame-ancestors 'none'`, `base-uri`,
  `form-action`, etc.) permanece **inalterado e não afrouxado**.

> **Regressão coberta por teste:** [`tests/unit/infra-config.test.ts`](../tests/unit/infra-config.test.ts)
> asserta que o `script-src` **contém** `'wasm-unsafe-eval'` e **não contém** `'unsafe-eval'`, além
> de preservar `'self'`, `'unsafe-inline'` e `https://static.cloudflareinsights.com`. O contrato
> **capacidade ↔ CSP** ([`tests/unit/csp-pagefind-contract.test.ts`](../tests/unit/csp-pagefind-contract.test.ts))
> deriva a presença do Pagefind (deps/build/lock/source) e exige a diretiva de WASM enquanto a
> capacidade existir. O header é aplicado pela Cloudflare Workers (Static Assets) a partir de
> `public/_headers`; o `npm run preview` local (Astro) **não** aplica `_headers`, por isso a prova
> de conteúdo fica no teste unitário **e** o harness E2E
> ([`scripts/serve-dist.mjs`](../scripts/serve-dist.mjs)) **replica o `_headers`** em todas as
> respostas — a busca Pagefind é exercitada de verdade sob a CSP em
> [`tests/e2e/search-csp.spec.ts`](../tests/e2e/search-csp.spec.ts) (prova que teria ficado vermelha
> com a CSP antiga).

---

## 9. Referências

- Workflows: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) · [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) · [`.github/workflows/preview.yml`](../.github/workflows/preview.yml)
- Config do Worker: [`wrangler.jsonc`](../wrangler.jsonc)
- Arquitetura de imagens (avif/webp + dimensões, issue `#47`): [`ARQUITETURA_IMAGENS.md`](./ARQUITETURA_IMAGENS.md)
- Cabeçalhos de segurança/cache: [`public/_headers`](../public/_headers)
- Política de versões/pinagem: [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)
- Checklist operacional de lançamento: [`CHECKLIST_LANCAMENTO_BETA.md`](./CHECKLIST_LANCAMENTO_BETA.md)
