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
        │  (audit · lint · astro check · vitest · build · e2e · lighthouse)
        ▼
workflow_run (conclusion == 'success', branch == main)
        │
        ▼
Deploy — Cloudflare Workers (Static Assets)  (.github/workflows/deploy.yml)
        │  checkpoint ref = workflow_run.head_sha
        ▼
npx --yes wrangler@4.174.0 deploy  →  produção
```

- O deploy **não** roda em paralelo com o CI: ele é disparado por
  `workflow_run` do workflow de CI, **e somente quando o CI conclui com `success`**
  (`github.event.workflow_run.conclusion == 'success'`).
- O checkout usa explicitamente `github.event.workflow_run.head_sha`, garantindo que
  exatamente o commit que passou no CI é o publicado (nunca o `main` mais recente, que
  pode ter avançado).
- **Versionamento de ações:** todas as `uses:` do workflow estão pinadas por SHA de commit
  (`actions/checkout@… v7.0.1`, `actions/setup-node@… v7.2.0`).
- **Wrangler pinado por versão exata:** `npx --yes wrangler@4.174.0 deploy`. A política do
  site ([`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)) exige **pin exato** —
  não usar a faixa `@4` nem `latest`, que poderiam introduzir uma minor/patch não auditada
  entre um deploy e outro.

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

Status atual: **implementados** por `.github/workflows/preview.yml`.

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
  push no mesmo PR cancela o preview anterior, publicando só a versão mais recente.
- **Versões acumulam no Workers:** cada upload cria uma versão persistente. Elas **não são
  removidas automaticamente**; a **limpeza é manual** pelo **dashboard Cloudflare →
  Workers & Pages → `estudemarxismo` → Deployments / Versions** quando o volume incomodar.
- Pin exato do `wrangler@4.174.0` (mesma política de pin do deploy de produção, §1).
- O **preview não substitui o CI**: o PR continua executando `ci.yml` (e2e + Lighthouse) em
  paralelo. A revisão combina leitura do código, CI verde e a URL de preview.

---

## 6. Troubleshooting

| Sintoma | Causa provável | Ação |
| :--- | :--- | :--- |
| Deploy **não dispara** após merge em `main` | CI não concluiu com `success`, ou kill-switch desligado | Verifique a run do CI na aba Actions; confirme `ENABLE_CLOUDFLARE_DEPLOY = true`. |
| Run de deploy **falhou** no build | Erro de build/teste isolado | Corrija e **re-execute** a run (**Re-run failed jobs**) ou faça novo push; o `workflow_run` reavalia o CI. |
| `Authentication error` / `401` do Wrangler | `CLOUDFLARE_API_TOKEN` expirado ou sem permissão | **Rotacione o secret** `CLOUDFLARE_API_TOKEN` (Cloudflare → My Profile → API Tokens) e re-execute a run. |
| `Account not found` | `CLOUDFLARE_ACCOUNT_ID` incorreto | Revise o secret com o Account ID real da conta Cloudflare. |
| Site publica versão antiga | Cache/CDN | Confirme o SHA no log do step de checkout; aguarde propagação do CDN; valide com `curl -sI https://estudemarxismo.com.br`. |
| Rollback não surte efeito visível | Cache de edge | Verifique via **Workers → Versions** qual versão está ativa; a mudança é imediata na origem. |

---

## 7. Referências

- Workflows: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) · [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) · [`.github/workflows/preview.yml`](../.github/workflows/preview.yml)
- Config do Worker: [`wrangler.jsonc`](../wrangler.jsonc)
- Cabeçalhos de segurança/cache: [`public/_headers`](../public/_headers)
- Política de versões/pinagem: [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)
- Checklist operacional de lançamento: [`CHECKLIST_LANCAMENTO_BETA.md`](./CHECKLIST_LANCAMENTO_BETA.md)
