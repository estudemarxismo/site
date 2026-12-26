# Guia de Administração para o Webmaster — `estudemarxismo.com.br`

Este manual técnico-operacional documenta **onde está cada peça estrutural do site** e o passo a passo para administrar menus, seções, categorias, páginas institucionais, SEO, internacionalização, o **painel editorial (CMS)** e o deploy em produção.

> **Ecossistema em duas frentes.** O **site público** (`estudemarxismo.com.br`) é um portal **estático** (Astro) versionado em `estudemarxismo/site`, publicado na **Cloudflare Workers**. O **painel editorial/administrativo (CMS)** roda separadamente em `central.estudemarxismo.com.br` (VPS Oracle via **Coolify**), e é por ele que grande parte das alterações de estrutura e todo o conteúdo editorial passam a ser feitos. Este guia cobre as duas frentes — veja a §2 para o painel e a §7 para o deploy de cada uma.

---

## 1. Mapa Rápido: "Onde está cada coisa"

| O que você quer alterar | Onde fica |
|---|---|
| **Painel editorial/administrativo (CMS)** | `https://central.estudemarxismo.com.br` — repositório `estudemarxismo/cms` (ver §2) |
| **Menus do cabeçalho e CTA principal** | Painel (Área do Webmaster) · ou `src/data/navigation.ts`, `src/components/SiteHeader.astro` |
| **Links e colunas do rodapé** | Painel (Área do Webmaster) · ou `src/components/SiteFooter.astro` |
| **As 6 seções/categorias temáticas e seus rótulos** | Painel (Área do Webmaster) · ou `src/lib/content-schemas.ts` (`CATEGORY_META`) |
| **Conteúdo editorial (textos, análises, glossário, trilhas, linha do tempo)** | Painel (fluxo **Publicar via PR**) — ver §2.3 |
| **Usuários e papéis (`escritor`/`revisor`/`webmaster`)** | Painel (Área do Webmaster → Usuários) |
| **Cores, fontes e tokens dos 3 temas (`Papel`, `Escuro`, `Sépia`)** | `docs/design-tokens.json`, `src/styles/global.css`, `src/styles/prose.css`, `src/styles/fonts.css` |
| **Layout base (`<head>`, SEO, Open Graph, preload, temas, PWA)** | `src/layouts/BaseLayout.astro` |
| **Layout das páginas de leitura longa** | `src/layouts/ReadingLayout.astro` |
| **Páginas estáticas e rotas** | `src/pages/` (cada pasta/arquivo vira uma URL) |
| **Componentes interativos (React Islands)** | `src/components/islands/` |
| **Grafo semântico e algoritmos de layout 2D/3D** | `src/lib/content-graph.ts`, `src/lib/graph-layout.ts` |
| **SEO / JSON-LD (`Schema.org`)** | `src/lib/seo.ts`, `src/pages/robots.txt.ts`, `scripts/generate-og.mjs` |
| **Idiomas e traduções de UI (`pt-br`, `es`, `en`)** | `src/i18n/locales.ts`, `src/i18n/ui.ts`, `astro.config.mjs` |
| **PWA, Service Worker e página `/offline/`** | `public/sw.js`, `public/manifest.webmanifest`, `src/pages/offline.astro` |
| **Headers HTTP de segurança (CSP, HSTS, cache)** | `public/_headers` |
| **Deploy do site (Cloudflare Workers) & CI** | `wrangler.jsonc`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml` |
| **Deploy do CMS (Coolify na VPS)** | repositório `estudemarxismo/cms` — `Dockerfile`, `docker-compose.yml`, `.github/workflows/deploy-cms.yml` |
| **Modo manutenção do site (ligar/desligar)** | Painel (Área do Webmaster) — ver §2.5 · runbook `docs/runbooks/manutencao-site.md` (repo `estudemarxismo/cms`) |
| **Estado do modo manutenção (API pública)** | `GET https://central.estudemarxismo.com.br/api/maintenance/state` |
| **Backups do banco do CMS** | Scheduled Task no Coolify (diária 03:00) → Cloudflare R2 — ver §2.6 · runbook `docs/runbooks/backup-restore.md` (repo `estudemarxismo/cms`) |
| **Versão/SHA no ar (prova do que está publicado)** | Rodapé do portal (`data-testid="footer-version"`) · `src/lib/app-version.ts` |

---

## 2. Painel editorial: `central.estudemarxismo.com.br`

O CMS é o painel onde escritores, revisores e webmasters criam, revisam e publicam conteúdo, e onde o **webmaster** edita a estrutura do site (cabeçalho, rodapé, menus, categorias, FAQ e páginas institucionais) e gerencia usuários/papéis.

### 2.1. Endereço e acesso — host canônico

> **Host canônico: `https://central.estudemarxismo.com.br`.**
> O host `admin.estudemarxismo.com.br` **não resolve** — sempre use `central.`.

1. Acesse `https://central.estudemarxismo.com.br`.
2. A primeira tela é o **login do Cloudflare Access (Zero Trust)** — o painel fica atrás de Zero Trust e não é acessível anonimamente.
3. Informe seu **e-mail autorizado** e receba/solicite um **código de uso único (OTP)** por e-mail para entrar. O acesso por e-mail/OTP cobre gratuitamente até 50 usuários; SSO pode ser configurado no time do Cloudflare.
4. O backend valida o JWT do Access (`Cf-Access-Jwt-Assertion`) — respostas `401`/`403` (`USER_INACTIVE`/`USER_NOT_PROVISIONED`) encerram a sessão e devolvem para o login.

> **Superfície técnica (para operação):** `GET /api/health` → `200` (`status: "ok"`) e `GET /api/version` para saber o release no ar. O host do painel **não** abre portas públicas: a VPS Oracle expõe o app só pelo **Cloudflare Tunnel (`cloudflared`)**.

### 2.2. Papéis e permissões

| Papel | Permissões |
| :--- | :--- |
| **`escritor`** | Cria e edita rascunhos próprios; envia conteúdo para revisão. |
| **`revisor`** | Revisa a fila editorial, solicita ajustes com notas, aprova e publica (abre/faz o merge do PR no GitHub). |
| **`webmaster`** | Tudo acima + edição da estrutura do site (cabeçalho, rodapé, menus, categorias, FAQ e páginas institucionais) + gestão de usuários/papéis. |

Usuário sem papel provisionado **não** entra (`USER_NOT_PROVISIONED`). Provisione o papel pela Área do Webmaster do próprio painel.

### 2.3. Fluxo editorial e publicação ("Publicar via PR")

O painel **nunca** faz `push` direto na `main` do site: ele sempre abre um **Pull Request**. O GitHub permanece a fonte da verdade do conteúdo publicado.

1. **Rascunho (`draft`)** — criado e salvo no painel. O rascunho é **lazy** (existe em memória até você clicar em **Salvar**) e **não há autosave**. Salvar é bloqueado se faltar campo obrigatório ou se `revisao_direitos_autorais` não estiver confirmado.
2. **Em revisão (`in_review`)** — o rascunho entra na **Fila de Revisão** e o revisor vê o *Live Preview* fiel (temas Papel/Escuro/Sépia) e o **diff contra a `main`**.
3. **Em PR (`pr_open`)** — o revisor/webmaster clica em **"Publicar via PR"** (`POST /api/drafts/:id/publish`). O backend:
   - roda o **gate de integridade do grafo** (referências/slugs/pré-requisitos — falha → `409 GRAPH_INTEGRITY`, nada vai ao Git) e o **`astro check`** (falha → `422`, nada vai ao Git);
   - cria a branch `editorial/<tipo>-<slug>`, gera os `.mdx`/`.json` no worktree e abre (ou atualiza) o **Pull Request** em `estudemarxismo/site`. A UI mostra o **link do PR** e o botão vira **"Atualizar PR"**.
4. **CI do PR** — a **CI** do repositório `site` valida o PR. Um PR **só de conteúdo** (`src/content/**`, `public/media/**`) roda o **gate rápido**: validação do schema de conteúdo (`astro check`) + build, **~4 min**, sem lint/E2E/Lighthouse — conteúdo inválido continua **reprovando** o PR. Um PR que toca **código** roda a suíte completa (lint, tipos, testes, build, E2E/Lighthouse). Enquanto o status for `pr_open` ou `published`, o painel **bloqueia a edição** para não divergir do arquivo já enviado ao Git.
5. **Merge → `published`** — o **merge do PR é SEMPRE manual**: o painel **não** faz auto-merge de conteúdo; quem publica mescla o PR no GitHub. No merge, o **webhook** GitHub (`pull_request.closed` com `merged: true`, via `POST /api/webhooks/github`) transita `pr_open → published` **sem nenhuma ação no painel** — o cartão "Em PR — aguardando merge" **flipa sozinho** para "Publicado" e o conteúdo passa a **somente leitura**. Um PR fechado **sem** merge devolve o rascunho para ajustes. O merge dispara o **deploy do site** (§7.2).
6. **Publicar de novo** — para alterar conteúdo já publicado, use **Criar nova revisão** (gera novo PR). O CMS força `status: "publicado"` no frontmatter ao publicar.

> **P0 conhecido (resolvido) — webhook preso em `pr_open`.** Se o PR for mesclado mas o painel continuar "Em PR — aguardando merge" (entrega do webhook aparece `200`/verde), o host pode estar atrás do **Cloudflare Access** **sem** a política de *Bypass* para `/api/webhooks/github`: o Access responde `302` para o login, o handler **não roda** e a entrega é registrada como `200` (a página de login). **Solução:** criar uma política de **Bypass** para `/api/webhooks/github` no Access app de `central.estudemarxismo.com.br` (mesmo tratamento de `/api/health`) e **reenviar a entrega** (Recent Deliveries → Redeliver). Confirma-se com `curl -s -o /dev/null -w '%{http_code}\n' -X POST https://central.estudemarxismo.com.br/api/webhooks/github -d '{}'` → a app responde `401` quando alcançada (`302` = Access interceptando).

### 2.4. Área do Webmaster (estrutura e usuários)

Além do fluxo editorial, o webmaster usa o painel para editar a **estrutura do site** (cabeçalho, rodapé, menus, categorias/seções, FAQ e páginas institucionais) e **gerenciar usuários/papéis**. As mesmas regras de qualidade valem: nada é publicável sem passar pelo **gate de CI verde** (§7), e as referências ao grafo de conhecimento são validadas antes do PR.

### 2.5. Modo manutenção do site (Área do Webmaster)

O **Modo manutenção** tira o portal público do ar **sem rebuild**: liga/desliga, pelo painel (Área do Webmaster), uma regra *Single Redirect* da Cloudflare que responde **`302`** em `estudemarxismo.com.br` (e `www.`), enviando os visitantes para [`/manutencao`](https://estudemarxismo.com.br/manutencao/). Os subdomínios administrativos (`central.`), `/fonts/`, `/_astro/` e `/brand/` **não** são redirecionados — o painel segue acessível durante a manutenção.

- **Ativar/desativar:** Área do Webmaster → controle **Modo Manutenção** → **confirme no diálogo** (o toggle exige confirmação explícita; só o papel `webmaster` aciona — outros papéis recebem `403 FORBIDDEN_ROLE`). O efeito na borda é imediato (~1 s), **sem deploy**.
- **Estado real:** o painel **relê** o estado da **Cloudflare** a cada leitura (não confia em espelho local) — o que você vê é o que está na borda. Quem alternou e quando fica em `audit_logs` (ação `maintenance.toggled`, com `from`/`to`).
- **Fim da manutenção:** ao desligar, quem tinha a URL `/manutencao` salva é devolvido para `/` automaticamente — a própria página consulta `GET https://central.estudemarxismo.com.br/api/maintenance/state` e, se o site já voltou (`enabled === false`), faz `location.replace('/')`. É um **gate no cliente com *fail-open***: se a API estiver fora/timeout, ele **não** redireciona (o visitante fica na tela; nunca há laço).
- **Regra e token (sem segredos):** a regra vive no *entrypoint* da fase `http_request_dynamic_redirect` da zona `estudemarxismo.com.br`; o CMS a lê e reenvia pela **Cloudflare Rulesets API** com um token de escopo **Zone → Dynamic URL Redirects → Edit** (runtime-only no Coolify). O **valor** do token nunca entra em log, resposta ou documento.
- **Lição operacional (evita quebrar o site):** a Cloudflare **não faz patch parcial**. Um `PATCH …/rulesets/{ruleset_id}/rules/{rule_id}` **substitui a definição inteira**; enviar só `{"enabled": …}` é **recusado** (o CMS devolve `502 CLOUDFLARE_API_ERROR`) e a regra na borda **não muda**. O corpo tem de ser a regra **completa** (`expression`/`action`/`action_parameters` intactos) com **apenas** `enabled` trocado. **Nunca** use `PUT` no ruleset inteiro (reescreve todas as regras da fase).
- **Runbook completo:** [`estudemarxismo/cms` → `docs/runbooks/manutencao-site.md`](https://github.com/estudemarxismo/cms/blob/main/docs/runbooks/manutencao-site.md).

### 2.6. Backups do CMS

O banco **SQLite** do CMS é copiado automaticamente **todo dia às 03:00** (Scheduled Task no Coolify, cron `0 3 * * *`).

- **Como:** o script `scripts/backup-sqlite.mjs` faz um *snapshot* consistente (online backup API do SQLite — **nunca** um `cp` simples), verifica a integridade, **cifra em AES-256-GCM** e envia para o **Cloudflare R2** (offsite).
- **Retenção:** **14 diários + 4 semanais** (*grandfather-father-son*).
- **Monitoramento (dead-man's switch):** ao fim de cada ciclo o script "pinga" o **Healthchecks.io**; o check alerta se um dia passar em branco (ex.: app em redeploy no minuto agendado).
- **Pedir um restore:** o restore **sobrescreve o banco atual** (operação destrutiva e técnica) — **acione o `@be`** (dono do back-end); suporte de VPS/volume, `@infra`; chave de cifra/R2/Healthchecks, **dono (Pedro)**.
- **Runbook completo:** [`estudemarxismo/cms` → `docs/runbooks/backup-restore.md`](https://github.com/estudemarxismo/cms/blob/main/docs/runbooks/backup-restore.md).

---

## 3. Gestão de Menus e Navegação

### 3.1. Cabeçalho e indicador de página ativa (`SiteHeader`)

1. Abra `src/data/navigation.ts`:
   - `NAV_ITEMS`: lista de links principais do menu desktop e mobile (`Início`, `Conteúdos`, `Linha do Tempo`, `Mapa do Conhecimento`, `Sobre`).
   - `START_CTA`: botão de destaque no canto direito (`Por onde começar?` → `/trilhas/#diagnostico`).
   - `CONTENT_PREFIXES` e `isCurrent(itemHref, pathname)`: define quais sub-rotas (ex.: `/estudo/`, `/analises/`, `/trilhas/`, `/glossario/`) mantêm o item **Conteúdos** sublinhado como ativo.
2. Sempre que adicionar uma nova rota de conteúdo sob **Conteúdos**, inclua seu prefixo em `CONTENT_PREFIXES`.
3. O componente visual que renderiza o menu (desktop + menu mobile `<details>`) está em `src/components/SiteHeader.astro`. *(Atenção: mantenha os links concisos para não quebrar a linha única no breakpoint `1024px` — isso é verificado pelo teste E2E `transitions-and-responsive.spec.ts`.)*

> **Pelo painel:** a mesma navegação pode ser editada na Área do Webmaster (§2.4); a alteração vira um PR e segue o gate de CI.

### 3.2. Rodapé (`SiteFooter`)

1. Abra `src/data/footer.ts` (módulo gerado pelo editor de Rodapé do CMS na publicação estrutural).
2. Edite `FOOTER_GROUPS` (colunas `Estudar` e `Projeto`) para incluir, renomear ou remover links; `FOOTER_TEXTS` guarda os textos institucional/licença/aviso e `FOOTER_LICENSE_LINKS`, os destinos fixos da licença.
3. `src/components/SiteFooter.astro` apenas renderiza esses dados — inclusive o botão de instalação do PWA, que acompanha o **último** grupo.

### 3.3. Destinos aceitos nos links da estrutura (allowlist)

Os `href` de `NAV_ITEMS`, `START_CTA`, `FOOTER_GROUPS` e `FAQ_GROUPS` são renderizados **crus** no atributo `href`, então só entram destinos da allowlist:

| Aceito | Exemplo |
| :--- | :--- |
| `https://` ou `http://` (com host) | `https://www.marxists.org/` |
| `mailto:` ou `tel:` (com destino) | `mailto:contato@estudemarxismo.com.br` |
| Caminho interno iniciado por `/` | `/textos/` |
| Âncora iniciada por `#` | `#conteudo` |

Ficam **de fora**: `javascript:`, `data:`, `vbscript:`, `file:`, `blob:` e qualquer outro esquema; URL protocol-relative (`//host`); caminho relativo sem `/` inicial; e href com espaço ou caractere de controle (o parser de URL do browser descarta TAB/CR/LF, então `java\tscript:` chegaria ao atributo como `javascript:`).

**Onde é aplicado:** no CMS (borda com `400 VALIDATION_ERROR` + serializadores do publish) e no portal — `classifyHref`/`isAllowedHref` em `src/lib/site-routes.ts` e o gate `tests/unit/href-allowlist.test.ts`, que roda no `npm test` e reprova citando o item e o destino. Link externo da estrutura sai automaticamente com `rel="noopener noreferrer"`.

---

## 4. Manutenção de Seções e Categorias

### 4.1. Alterar títulos, descrições ou ordem das 6 seções

- A definição central das 6 categorias está em `src/lib/content-schemas.ts` (`CATEGORIAS_PRINCIPAIS` e `CATEGORY_META`).
- Os dados auxiliares da Home (acordeão espacial) ficam em `src/data/sections.ts` e são renderizados por `src/components/islands/AtlasAccordionHome.tsx` + `src/components/islands/ConceptGraph.tsx` em `src/pages/index.astro`.

### 4.2. Alterar cores ou contraste das categorias

- Os tokens de cor por categoria (`--cat-materialismo-*`, `--cat-economia-*`, etc.) para os 3 temas (`papel`, `dark`, `sepia`) ficam em `src/styles/global.css` (e documentados em `docs/design-tokens.json`).
- **Identidade atual (`docs/design-tokens.json`, v2.3.0):** o tema claro **Papel** usa o **Cinza-Papel `#f2f2f0`**; títulos em **Archivo 900** (`font-display`), corpo de leitura em **Source Serif 4**, interface em **IBM Plex Sans** (monoespaçada: IBM Plex Mono). A antiga identidade *creme + Fraunces* foi **removida** em 17/12/2026.
- **Importante:** qualquer ajuste de cor precisa manter contraste mínimo **WCAG 2.2 AA (`4.5:1`)** — sempre rode `npm run test:e2e` após alterar cores.

---

## 5. Páginas Institucionais, Redirecionamentos e FAQ

- **Sobre o Projeto:** `src/pages/sobre/index.astro` (`/sobre/`)
- **Apoie (Sustentabilidade, OpenCollective e Pix):** `src/pages/apoie/index.astro` (`/apoie/`)
- **Guia do Estudante:** `src/pages/estudantes/index.astro` (`/estudantes/`)
- **FAQ (com JSON-LD `FAQPage`):** `src/pages/estudantes/faq/index.astro` (`/estudantes/faq/`) — editar o array `FAQ_GROUPS` atualiza automaticamente o HTML e o `FAQPage` no Schema.org.
- **Privacidade & Meu Progresso:** `src/pages/privacidade/index.astro` (`/privacidade/`) + `src/components/islands/LocalDataPanel.tsx`
- **Acessibilidade:** `src/pages/acessibilidade/index.astro` (`/acessibilidade/`)
- **Redirecionamentos / Aliases:** `src/pages/classicos/index.astro`, `src/pages/cursos/index.astro`, `src/pages/faq/index.astro`
- **Páginas especiais:** `src/pages/404.astro`, `src/pages/offline.astro`, `src/pages/manutencao.astro` (`noindex, nofollow`)

---

## 6. SEO, Open Graph, Sitemap, i18n e PWA

### 6.1. Dados Estruturados JSON-LD & Open Graph

- Helpers de `Schema.org` (`WebSite`, `Book`, `ScholarlyArticle`, `Course`, `FAQPage`, `BreadcrumbList`) ficam em `src/lib/seo.ts`.
- Meta tags canônicas, `hreflang`, `og:*` e `twitter:*` são injetadas por `src/layouts/BaseLayout.astro`.
- Para regenerar a imagem Open Graph padrão (`public/og/atlas-dialetico.png`, `1200×630`):

  ```sh
  node scripts/generate-og.mjs
  ```

### 6.2. `robots.txt`, Sitemap e RSS

- `src/pages/robots.txt.ts` gera `/robots.txt` em build-time (permite `/`, bloqueia `/manutencao/` e `/offline/`).
- `@astrojs/sitemap` em `astro.config.mjs` gera `/sitemap-index.xml` e `/sitemap-0.xml` (excluindo `/manutencao` e `/offline`).
- `src/lib/rss.ts` e `src/pages/rss.xml.ts` geram `/rss.xml` com textos, análises e trilhas.

### 6.3. Internacionalização (`i18n`)

- `astro.config.mjs` configura `defaultLocale: 'pt-br'` e `locales: ['pt-br', 'es', 'en']` (`prefixDefaultLocale: false`).
- `src/i18n/locales.ts` calcula URLs canônicas, links `hreflang` e prefixos `/es/` e `/en/` com fallback seguro para PT-BR.
- `src/i18n/ui.ts` armazena os textos traduzíveis da interface (`useTranslations(locale)`).

### 6.4. Service Worker & Cache Offline (`PWA`)

- Arquivo em `public/sw.js`. Sempre que mudar a lógica de cache ou os recursos pré-cacheados em `CORE_PRECACHE`, incremente `CACHE_VERSION` (ex.: `'v3'` → `'v4'`) para forçar renovação nos navegadores dos leitores.
- **Rotas sensíveis a estado em runtime nunca são cacheadas.** `/manutencao` decide no cliente se o visitante volta para `/`, então o SW a trata como *network-only* (`RUNTIME_STATE_ROUTE_RE`) e `public/_headers` envia `Cache-Control: no-store` para `/manutencao` e `/manutencao/*`. Ao criar outra rota desse tipo, repita o padrão (SW + `_headers` + bump de `CACHE_VERSION` + teste) — ver [`DEPLOY.md` §7.1](./DEPLOY.md#71-rotas-sensíveis-a-estado-em-runtime-manutencao--regra-permanente).

---

## 7. Infraestrutura, Segurança, Analytics & Deploy

### 7.1. Headers HTTP e CSP (`public/_headers`)

- Define `X-Frame-Options: DENY`, `Strict-Transport-Security` (HSTS), `Referrer-Policy`, `Permissions-Policy`, `Cache-Control` (`immutable` para `/_astro/*`, `/fonts/*`, `/icons/*`) e `Content-Security-Policy` (CSP).
- A CSP atual libera `https://static.cloudflareinsights.com` (`script-src`) e `https://cloudflareinsights.com` (`connect-src`) para o Cloudflare Web Analytics sem cookies, além de `https://www.youtube-nocookie.com` apenas em `frame-src` (carregado somente após clique do leitor).
- O `script-src` também inclui **`'wasm-unsafe-eval'`** — necessário para a **busca Pagefind 1.6**, que compila o índice como **WebAssembly**. É a exceção mínima (só WASM); **não** usar `'unsafe-eval'` (libera `eval()`/`new Function()` e é vetor de XSS). Detalhes e teste de regressão em [`DEPLOY.md` §8.1](./DEPLOY.md#81-csp-e-o-wasm-do-pagefind--por-que-wasm-unsafe-eval-e-não-unsafe-eval).

### 7.2. Pipelines no GitHub Actions (site)

1. **CI (`.github/workflows/ci.yml`):** roda em todo `push`/`pull_request` para `main`:
   - `npm ci` → `npm audit --audit-level=high` → `npm audit signatures`
   - `npm run lint` → `npx astro check` → `npm test` (Vitest)
   - `npm run build` (Astro + Pagefind) → Playwright (`tests/e2e/` + `axe-core` WCAG 2.2 AA + auditoria LGPD/GDPR) → Lighthouse CI (`lighthouserc.json`, Performance >= 95, Accessibility >= 98).
2. **Deploy (`.github/workflows/deploy.yml`):** roda automaticamente na `main` **somente após o CI concluir com `success`** (`workflow_run`), ou manualmente via `workflow_dispatch`:
   - Publica `dist/` via `npx --yes wrangler@4 deploy` usando `wrangler.jsonc` e os Secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` (além da Variable `ENABLE_CLOUDFLARE_DEPLOY = true`).

> **Versionamento (semver a cada commit).** Todo commit de mudança bumpa a versão **no mesmo commit** (feat→minor, fix/perf/refactor→patch, breaking→major; docs/chore/ci/test/style **sem** bump). O **rodapé** do portal mostra a versão no ar no formato **`v<semver> · <sha> · <data>`** (ex.: `v0.2.2 · 4a68eb7 · 18/12/2026 19:11`), com link para o commit — é assim que você confere **o que está publicado** em produção. Os valores são injetados no build por `PUBLIC_APP_VERSION`/`PUBLIC_COMMIT_SHA`/`PUBLIC_BUILT_AT` (`src/lib/app-version.ts`).

### 7.3. Deploy do CMS (`central.estudemarxismo.com.br`)

> **Não confundir os dois deploys.** O **site** é estático (Cloudflare Workers, §7.2). O **CMS** é um app **Docker (Dockerfile/compose)** rodando na **VPS Oracle** (`cms` + `cloudflared`) e publicado pelo **Coolify**.

- **Gate obrigatório:** só vai para produção o commit com a **CI verde** (jobs `quality` + `e2e` do repositório `cms`).
- **Caminho normal:** ao **mergear o PR** em `main`, o workflow `.github/workflows/deploy-cms.yml` (`workflow_run` do CI) dispara o deploy **somente depois do CI verde** — o auto-deploy do Coolify por push está **desligado**. Ou seja: *mergeie e aguarde a CI; o deploy vem sozinho.*
- **Fallback manual (CI/API fora do ar):** abra a aplicação do CMS no **painel do Coolify** → **Deploy** (reconstrói a imagem do `Dockerfile` e troca o container).
- **Verificação pós-deploy:** `curl -s https://central.estudemarxismo.com.br/api/health | jq .` deve retornar `status: "ok"`, e `/api/version` mostra o release no ar.
- **Rollback:** no CMS, reverta a **imagem** anterior pelo Coolify; no site, reverta o commit/PR em `estudemarxismo/site` (o deploy volta a rodar após a CI verde).

### 7.4. Checklist de Rotina após Manutenções Estruturais

Antes de enviar alterações estruturais, execute:

```sh
npm run lint && npx astro check && npm test && npm run build && npm run test:e2e
```

Para publicar manualmente do computador local (quando autenticado com `npx wrangler login`):

```sh
npm run build && npx wrangler deploy
```

> **Fluxo preferido:** abra tudo por **Pull Request** (pelo painel ou pelo Git) — **nunca** `push` direto na `main`. O gate de **CI verde** é o mesmo nos dois caminhos e é o que autoriza o deploy.
