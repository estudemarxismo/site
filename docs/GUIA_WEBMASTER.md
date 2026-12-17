# Guia de Administração para o Webmaster — `estudemarxismo.com.br`

Este manual técnico-operacional documenta **onde está cada peça estrutural do site** e o passo a passo para administrar menus, seções, categorias, páginas institucionais, SEO, internacionalização e deploy em produção na Cloudflare.

---

## 1. Mapa Rápido: "Onde está cada coisa"

| O que você quer alterar | Caminho no repositório |
|---|---|
| **Menus do cabeçalho e CTA principal** | `src/data/navigation.ts`, `src/components/SiteHeader.astro` |
| **Links e colunas do rodapé** | `src/components/SiteFooter.astro` |
| **As 6 seções/categorias temáticas e seus rótulos** | `src/lib/content-schemas.ts` (`CATEGORY_META`) |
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
| **Deploy Cloudflare Workers & CI** | `wrangler.jsonc`, `.github/workflows/ci.yml`, `.github/workflows/deploy.yml` |

---

## 2. Gestão de Menus e Navegação

### 2.1. Cabeçalho e indicador de página ativa (`SiteHeader`)
1. Abra `src/data/navigation.ts`:
   - `NAV_ITEMS`: lista de links principais do menu desktop e mobile (`Início`, `Conteúdos`, `Linha do Tempo`, `Mapa do Conhecimento`, `Sobre`).
   - `START_CTA`: botão de destaque no canto direito (`Por onde começar?` → `/trilhas/#diagnostico`).
   - `CONTENT_PREFIXES` e `isCurrent(itemHref, pathname)`: define quais sub-rotas (ex.: `/estudo/`, `/analises/`, `/trilhas/`, `/glossario/`) mantêm o item **Conteúdos** sublinhado como ativo.
2. Sempre que adicionar uma nova rota de conteúdo sob **Conteúdos**, inclua seu prefixo em `CONTENT_PREFIXES`.
3. O componente visual que renderiza o menu (desktop + menu mobile `<details>`) está em `src/components/SiteHeader.astro`. *(Atenção: mantenha os links concisos para não quebrar a linha única no breakpoint `1024px` — isso é verificado pelo teste E2E `transitions-and-responsive.spec.ts`.)*

### 2.2. Rodapé (`SiteFooter`)
1. Abra `src/components/SiteFooter.astro`.
2. Edite o array `groups` (`Estudar` e `Projeto`) para incluir, renomear ou remover links do rodapé.

---

## 3. Manutenção de Seções e Categorias

### 3.1. Alterar títulos, descrições ou ordem das 6 seções
- A definição central das 6 categorias está em `src/lib/content-schemas.ts` (`CATEGORIAS_PRINCIPAIS` e `CATEGORY_META`).
- Os dados auxiliares da Home (acordeão espacial) ficam em `src/data/sections.ts` e são renderizados por `src/components/islands/AtlasAccordionHome.tsx` + `src/components/islands/ConceptGraph.tsx` em `src/pages/index.astro`.

### 3.2. Alterar cores ou contraste das categorias
- Os tokens de cor por categoria (`--cat-materialismo-*`, `--cat-economia-*`, etc.) para os 3 temas (`papel`, `dark`, `sepia`) ficam em `src/styles/global.css` (e documentados em `docs/design-tokens.json`).
- **Importante:** qualquer ajuste de cor precisa manter contraste mínimo **WCAG 2.2 AA (`4.5:1`)** — sempre rode `npm run test:e2e` após alterar cores.

---

## 4. Páginas Institucionais, Redirecionamentos e FAQ

- **Sobre o Projeto:** `src/pages/sobre/index.astro` (`/sobre/`)
- **Apoie (Sustentabilidade, OpenCollective e Pix):** `src/pages/apoie/index.astro` (`/apoie/`)
- **Guia do Estudante:** `src/pages/estudantes/index.astro` (`/estudantes/`)
- **FAQ (com JSON-LD `FAQPage`):** `src/pages/estudantes/faq/index.astro` (`/estudantes/faq/`) — editar o array `FAQ_GROUPS` atualiza automaticamente o HTML e o `FAQPage` no Schema.org.
- **Privacidade & Meu Progresso:** `src/pages/privacidade/index.astro` (`/privacidade/`) + `src/components/islands/LocalDataPanel.tsx`
- **Acessibilidade:** `src/pages/acessibilidade/index.astro` (`/acessibilidade/`)
- **Redirecionamentos / Aliases:** `src/pages/classicos/index.astro`, `src/pages/cursos/index.astro`, `src/pages/faq/index.astro`
- **Páginas especiais:** `src/pages/404.astro`, `src/pages/offline.astro`, `src/pages/manutencao.astro` (`noindex, nofollow`)

---

## 5. SEO, Open Graph, Sitemap, i18n e PWA

### 5.1. Dados Estruturados JSON-LD & Open Graph
- Helpers de `Schema.org` (`WebSite`, `Book`, `ScholarlyArticle`, `Course`, `FAQPage`, `BreadcrumbList`) ficam em `src/lib/seo.ts`.
- Meta tags canônicas, `hreflang`, `og:*` e `twitter:*` são injetadas por `src/layouts/BaseLayout.astro`.
- Para regenerar a imagem Open Graph padrão (`public/og/atlas-dialetico.png`, `1200×630`):
  ```sh
  node scripts/generate-og.mjs
  ```

### 5.2. `robots.txt`, Sitemap e RSS
- `src/pages/robots.txt.ts` gera `/robots.txt` em build-time (permite `/`, bloqueia `/manutencao/` e `/offline/`).
- `@astrojs/sitemap` em `astro.config.mjs` gera `/sitemap-index.xml` e `/sitemap-0.xml` (excluindo `/manutencao` e `/offline`).
- `src/lib/rss.ts` e `src/pages/rss.xml.ts` geram `/rss.xml` com textos, análises e trilhas.

### 5.3. Internacionalização (`i18n`)
- `astro.config.mjs` configura `defaultLocale: 'pt-br'` e `locales: ['pt-br', 'es', 'en']` (`prefixDefaultLocale: false`).
- `src/i18n/locales.ts` calcula URLs canônicas, links `hreflang` e prefixos `/es/` e `/en/` com fallback seguro para PT-BR.
- `src/i18n/ui.ts` armazena os textos traduzíveis da interface (`useTranslations(locale)`).

### 5.4. Service Worker & Cache Offline (`PWA`)
- Arquivo em `public/sw.js`. Sempre que mudar a lógica de cache ou os recursos pré-cacheados em `PRECACHE_URLS`, incremente `CACHE_VERSION` (ex.: `'v2'` → `'v3'`) para forçar renovação nos navegadores dos leitores.

---

## 6. Infraestrutura, Segurança, Analytics & Deploy

### 6.1. Headers HTTP e CSP (`public/_headers`)
- Define `X-Frame-Options: DENY`, `Strict-Transport-Security` (HSTS), `Referrer-Policy`, `Permissions-Policy`, `Cache-Control` (`immutable` para `/_astro/*`, `/fonts/*`, `/icons/*`) e `Content-Security-Policy` (CSP).
- A CSP atual libera `https://static.cloudflareinsights.com` (`script-src`) e `https://cloudflareinsights.com` (`connect-src`) para o Cloudflare Web Analytics sem cookies, além de `https://www.youtube-nocookie.com` apenas em `frame-src` (carregado somente após clique do leitor).
- O `script-src` também inclui **`'wasm-unsafe-eval'`** — necessário para a **busca Pagefind 1.6**, que compila o índice como **WebAssembly**. É a exceção mínima (só WASM); **não** usar `'unsafe-eval'` (libera `eval()`/`new Function()` e é vetor de XSS). Detalhes e teste de regressão em [`DEPLOY.md` §8.1](./DEPLOY.md#81-csp-e-o-wasm-do-pagefind--por-que-wasm-unsafe-eval-e-não-unsafe-eval).

### 6.2. Pipelines no GitHub Actions
1. **CI (`.github/workflows/ci.yml`):** roda em todo `push`/`pull_request` para `main`:
   - `npm ci` → `npm audit --audit-level=high` → `npm audit signatures`
   - `npm run lint` → `npx astro check` → `npm test` (Vitest)
   - `npm run build` (Astro + Pagefind) → Playwright (`tests/e2e/` + `axe-core` WCAG 2.2 AA + auditoria LGPD/GDPR) → Lighthouse CI (`lighthouserc.json`, Performance >= 95, Accessibility >= 98).
2. **Deploy (`.github/workflows/deploy.yml`):** roda automaticamente na `main` **somente após o CI concluir com `success`** (`workflow_run`), ou manualmente via `workflow_dispatch`:
   - Publica `dist/` via `npx --yes wrangler@4 deploy` usando `wrangler.jsonc` e os Secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` (além da Variable `ENABLE_CLOUDFLARE_DEPLOY = true`).

### 6.3. Checklist de Rotina após Manutenções Estruturais
Antes de enviar alterações estruturais, execute:
```sh
npm run lint && npx astro check && npm test && npm run build && npm run test:e2e
```
Para publicar manualmente do computador local (quando autenticado com `npx wrangler login`):
```sh
npm run build && npx wrangler deploy
```
