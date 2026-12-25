# Handoff — Fase 1: Fundação Técnica & Design System

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 1 — Fundação Técnica & Design System` (Milestone `#2` — **CLOSED**)
- **Data de conclusão:** 13/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Handoff anterior consultado:** [`docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md)
- **Issues concluídas:** `#1` (Done), `#2` (Done), `#3` (Done)
- **Commits de referência:** `9f08177`, `a300c47`, `0668fc4`, `faf0f01`, `147d9a8`, `4182276`

---

## 1. Inventário de Entregáveis Concluídos

### Issue `#1` — Scaffold Estável/LTS, Lint, Testes & Husky

- **Governança de versões:** [`.npmrc`](../../.npmrc) (`save-exact=true`, `engine-strict=true`), [`.node-version`](../../.node-version) (`26`), [`package.json`](../../package.json) e `package-lock.json` com **100% versões estáveis/LTS pinadas** (0 pre-release, 0 conflitos de `peerDependencies`, 0 vulnerabilidades `high`/`critical`):
  - `astro@7.4.14`, `@astrojs/mdx@8.1.6`, `@astrojs/react@7.1.9`, `@astrojs/sitemap@3.7.7`, `@astrojs/check@0.9.12`
  - `tailwindcss@4.3.5`, `@tailwindcss/vite@4.3.5`, `@tailwindcss/typography@0.5.20`
  - `react@19.3.1`, `react-dom@19.3.1`, `motion@14.14.0`, `@floating-ui/react@0.27.20`, `lucide-react@1.88.0`
  - `typescript@6.0.3`, `eslint@10.16.0`, `typescript-eslint@8.74.0`, `eslint-plugin-astro@3.2.3`, `eslint-plugin-jsx-a11y-x@0.2.1`
  - `vitest@5.1.2`, `@testing-library/react@16.3.3`, `@testing-library/jest-dom@7.0.1`, `@testing-library/user-event@14.6.14`, `jsdom@31.0.1`
  - `@playwright/test@1.65.2`, `@axe-core/playwright@4.14.1`, `husky@9.1.7`
- **Configuração e gate pré-commit:** [`astro.config.mjs`](../../astro.config.mjs), [`tsconfig.json`](../../tsconfig.json), [`eslint.config.mjs`](../../eslint.config.mjs), [`vitest.config.ts`](../../vitest.config.ts), [`playwright.config.ts`](../../playwright.config.ts), [`.husky/pre-commit`](../../.husky/pre-commit) (`npm run lint && npx astro check && npm test`).

### Issue `#2` — Design System, 3 Temas, 6 Categorias & Fontes Self-Hosted

- **20 arquivos `.woff2` OFL (`latin` + `latin-ext`)** em `public/fonts/` + [`src/styles/fonts.css`](../../src/styles/fonts.css) (zero requisições externas — LGPD/GDPR).
- [`src/styles/global.css`](../../src/styles/global.css): tokens `v2.2.1` com **zero `#ffffff` puro**, `@custom-variant dark` e `@custom-variant sepia`, 6 categorias editoriais, tokens de motion, `:focus-visible`, `@media (prefers-reduced-motion: reduce)` e `@media print`.
- [`src/styles/prose.css`](../../src/styles/prose.css): tipografia protagonista (`19–21px`, `leading: 1.65`, `max-width: 680px`), `.glossary-term`, `.footnotes` e classes da **Lanterna de Leitura**.
- [`src/lib/theme.ts`](../../src/lib/theme.ts) e script crítico inline anti-FOUC em [`src/layouts/BaseLayout.astro`](../../src/layouts/BaseLayout.astro) (com `<ClientRouter />` e `astro:after-swap`).

### Issue `#3` — Cloudflare Workers Static Assets, CI/CD, Dependabot & Modo Manutenção

- [`wrangler.jsonc`](../../wrangler.jsonc) (`assets.directory: "./dist"`, `not_found_handling: "404-page"`, `html_handling: "auto-trailing-slash"`, sem Worker script).
- [`public/_headers`](../../public/_headers): `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, CSP estrito (`youtube-nocookie.com` apenas em `frame-src`) e cache `immutable` para `/_astro/*` e `/fonts/*`.
- [`src/pages/manutencao.astro`](../../src/pages/manutencao.astro) (`/manutencao`, `noindex, nofollow`, pronto para Cloudflare Redirect Rule `302` em 1 clique — Opção 1) e [`src/pages/404.astro`](../../src/pages/404.astro).
- [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) (`permissions: contents: read`, actions pinadas por SHA completo de 40 caracteres) e [`.github/dependabot.yml`](../../.github/dependabot.yml) (`cooldown`: `7d` minor/patch, `90d` major).
- [`docs/DEPLOY_CLOUDFLARE.md`](../DEPLOY_CLOUDFLARE.md): guia de conexão ao Workers Builds + interruptor de manutenção em 1 clique.
- **Suíte de testes atual:** `15/15` testes unitários (4 arquivos) + `4/4` testes E2E Playwright com `axe-core` (0 violações `critical`/`serious`, 0 requisições 404 em fontes).

---

## 2. Decisões Editoriais e de Processo Consolidadas na Fase 1

- **Vocabulário PT-BR da interface pública:**
  - Navegação principal: **`Início`** (nunca *"Atlas"*).
  - Biblioteca / textos / página 404: **`acervo`** (nunca *"prancha"*).
  - As 6 grandes áreas temáticas da Home: **`seção`** (nunca *"prancha"*).
- **Modo Manutenção:** adotada **Opção 1** (página estática `/manutencao` + Cloudflare Redirect Rule `302` ligável em 1 clique no painel da Cloudflare, sem rebuild).
- **Verificação ao final de cada Issue:** sempre fornecer ao autor a seção **"Como verificar antes de aprovar"** com passos objetivos antes de encerrar a Issue.
- **Status sincronizado no GitHub:** manter sempre sincronizados o Status nativo da Issue (`setIssueStatus`) e o card no Kanban Project `#3` (`In Progress` → `In Review` → `Done`).

---

## 3. Lições Aprendidas na Fase 1

1. **ESLint 10 + `eslint-plugin-astro@3.2.3` exige `eslint-plugin-jsx-a11y-x`:**
   - `eslint-plugin-jsx-a11y@6.10.2` declara peer apenas até `eslint ^9`, gerando conflito com ESLint 10. O fork oficial `eslint-plugin-jsx-a11y-x@0.2.1` (aceito pelo `eslint-plugin-astro`) resolve com 0 conflitos e exporta `configs.recommended` em flat config.
2. **Playwright `webServer` sob proxy HTTP local no Windows:**
   - Usar `url: 'http://127.0.0.1:4321'` no `playwright.config.ts` pode gerar falso positivo de porta ocupada quando há proxy HTTP no ambiente. Usar **`port: 4321`** (checagem TCP direta em `127.0.0.1`) com `npx astro preview --host 127.0.0.1 --port 4321` elimina o problema.
3. **Incompatibilidade nominal de `Page` entre `@playwright/test` e `@axe-core/playwright`:**
   - Como os dois pacotes podem aninhar versões ligeiramente distintas de `playwright-core`, tipar a chamada como `page as unknown as ConstructorParameters<typeof AxeBuilder>[0]['page']` mantém TypeScript strict e ESLint 10 limpos sem usar `any`.
4. **Evitar `<link rel="preload">` de fontes não utilizadas na página:**
   - Pré-carregar fontes que não são usadas above-the-fold gera warnings no Console do Firefox/Chromium. Com fontes `.woff2` self-hosted + `font-display: swap` + cache `immutable`, o carregamento já é instantâneo e o Console permanece 100% limpo.
5. **ESLint 10 valida também `<script is:inline>` em arquivos `.astro`:**
   - Usar `const`/`let` e `catch {` (sem `var` ou variáveis não utilizadas) dentro de scripts inline no `BaseLayout.astro`.

---

## 4. Próximos Passos (Entrada da Fase 2 — Core Visual & Leitura Longa)

> **Atenção:** Aguardar autorização explícita do autor antes de iniciar a Fase 2. Ao iniciar, ler obrigatoriamente este documento e o [`HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md).

Sequência planejada do Milestone `#3` (`Fase 2 — Core Visual Atlas Dialético & Leitura`):

1. **Issue `#4`:** Header global (`Início`, `Trilhas`, `Mapa do Conhecimento`, `Linha do Tempo`, `Sobre`, busca `⌘K`, seletor `Papel / Arquivo / Sépia`) + **Home com Acordeão Espacial de 6 seções** (desktop vertical / mobile barras horizontais `>= 48px`) + faixa de 4 Trilhas de Estudo.
2. **Issue `#5`:** **Grafo Conceitual Interativo** (física orgânica *force-directed* + flutuação calma + pausa em hover/foco + `prefers-reduced-motion` + **Modo Lista Acessível A11y**).
3. **Issue `#6`:** **Página de Leitura Longa** (`680px` prosa `Source Serif 4`, Régua Cronológica, Minimapa geométrico, barra de áudio/ABNT/impressão, créditos MIA `CC BY-SA 4.0`).
4. **Issue `#7`:** **Modo Foco "Lanterna de Leitura"** (silenciamento de interface + destaque de parágrafo ativo + barra flutuante).
5. **Issue `#8`:** **Glossário Crítico & Notas de Rodapé** (`@floating-ui/react` no desktop + Bottom Sheet no mobile).
6. **Issue `#9`:** **Diagramas Didáticos ISOTYPE (`D — M — D'`, Jornada de Trabalho) & VideoCard click-to-load (`youtube-nocookie.com`)**.
