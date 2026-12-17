# estudemarxismo.com.br — Atlas Dialético

Plataforma educacional **livre, aberta, sem anúncios e sem fins lucrativos** dedicada ao estudo profundo do Marxismo em língua portuguesa — construída com o texto longo como protagonista, design editorial contemporâneo (**Atlas Dialético**) e ferramentas 100% locais para **foco, estudo ativo e leitura offline**.

---

## Recursos em Produção (Fases 1–4 Concluídas · Soft Beta no Ar)

- **Home em Acordeão Espacial & Mini-Grafos Dinâmicos (`/`):** 6 seções editoriais color-coded (`01 Materialismo Histórico` a `06 Questão Nacional & Colonial`) que se expandem revelando um **mini-grafo dinâmico real** da categoria (alimentado diretamente pelo acervo) e obras-chave por nível (`Iniciante`, `Intermediário`, `Avançado`).
- **Folha de Leitura Longa (`Source Serif 4` + `Archivo` + `IBM Plex`):** medida confortável de `680px`, HTML estático sem hidratação no corpo do texto, **3 temas validados WCAG 2.2 AA/AAA** (`Papel`, `Arquivo Escuro`, `Sépia`), seleção de texto em carmesim, régua cronológica com progresso, minimapa lateral + Sumário (`T`), cópia de citação **ABNT NBR 6023** e impressão limpa em modo apostila (`@media print`).
- **Ferramentas de Estudo & Foco (100% Local-First):**
  - **Modo Foco (`F`) & Lanterna de Leitura (`L`)** com controle de fonte (`19 / 21 / 23px`), espaçamento e barra flutuante recolhível.
  - **Glossário Inline (`?`) & Notas de Rodapé** em popovers acessíveis (`@floating-ui/react`) e *Bottom Sheet* no mobile.
  - **Grifos & Anotações Offline (`N`):** seleção de trechos em 4 cores e notas pessoais salvos no navegador (`IndexedDB` + fallback local), com exportação/importação `.json` e caderno `.md` em **Privacidade & Meu Progresso (`/privacidade/`)**.
  - **Textos Paralelos (`Exibir Original`):** comparação lado a lado (desktop) ou intercalada (mobile) com trechos no idioma original.
  - **Diagramas ISOTYPE & Apoio Multimídia:** esquemas didáticos interativos passo a passo (`D — M — D'` e Jornada de Trabalho) e videoaulas *privacy-first* (*click-to-load*).
  - **Player de Áudio / Leitura em Voz Alta (`Ouvir`):** narração local via Web Speech API (PT-BR, seleção e persistência de voz, `0.8x–2x`, acompanhamento de parágrafo) + suporte a áudio gravado (`audio_url`).
- **Acervo Piloto & Índices Multi-Eixo:** **10 textos clássicos**, **13 análises/guias/perfis/dossiês**, **25 verbetes críticos** no Glossário (`/glossario/`), **4 Trilhas de Estudo** (`/trilhas/` com diagnóstico *"Por onde começar?"* e mini-quizzes locais) e **12 marcos históricos** na Linha do Tempo Dialética (`/linha-do-tempo/` com **Síntese Visual** ISOTYPE).
- **Mapa do Conhecimento (`/mapa-do-conhecimento/`):** grafo interativo em **globo 3D (Canvas 2D 60fps)** ligando os **69 itens** e **412 conexões** do acervo, com busca, filtros, expansão de tela inteira, Play/Pause e **Modo Lista Acessível**.
- **Busca Full-Text Local (`⌘K` / `Ctrl+K`):** índice estático `Pagefind` carregado sob demanda.
- **SEO Acadêmico, Open Graph & Estrutura i18n:** `/robots.txt`, `/sitemap-index.xml`, URLs canônicas, `hreflang` (`pt-BR` padrão + fallback `/es/` e `/en/`), imagem Open Graph `1200×630` ([`atlas-dialetico.png`](public/og/atlas-dialetico.png)) e JSON-LD (`WebSite`, `Book`, `ScholarlyArticle`, `Course`, `FAQPage`, `BreadcrumbList`).
- **PWA Offline & Feed RSS (`/rss.xml`):** instalável no celular/desktop (`manifest.webmanifest` + Service Worker `/sw.js` para releitura offline + fallback `/offline/`, com cache dedicado de episódios `/audio/*` — *cache-first* com orçamento LRU de 10 arquivos/50 MB e suporte a `Range`) e assinatura RSS 2.0 / Atom sem cadastro de e-mail.
- **Sustentabilidade Transparente (`/apoie/`):** 100% gratuito e sem anúncios, com previsão de apoio voluntário via OpenCollective e Pix.

### Prévia dos Conceitos Aprovados

| Home Escura & Grafo Conceitual | Leitura Longa (Sépia + Foco + Glossário) |
|---|---|
| ![Home Modo Escuro](docs/mockups/02-home-modo-escuro-grafo.jpg) | ![Leitura Sépia](docs/mockups/03-leitura-sepia-foco-glossario.jpg) |

| Linha do Tempo & Explorador ISOTYPE | Mobile Responsivo (3 telas) |
|---|---|
| ![Linha do Tempo ISOTYPE](docs/mockups/04-linha-do-tempo-isotype.jpg) | ![Mobile Responsivo](docs/mockups/05-mobile-responsivo.jpg) |

---

## Stack Técnica (Estável & LTS)

- **Runtime & Tipagem:** Node.js `26 LTS` (fallback `24 LTS`) + TypeScript `6.0.3`
- **Framework:** Astro `7.4.14` (SSG, Content Collections via `astro/zod`, View Transitions `<ClientRouter />`, `@astrojs/sitemap`)
- **Interatividade & Motion:** React `19.3.1` Islands (`@astrojs/react`) + Motion `14.14.0` + `@floating-ui/react 0.27.20` + `lucide-react`
- **Estilos:** Tailwind CSS `4.3.5` (`@tailwindcss/vite`, `@custom-variant dark/sepia`, `@tailwindcss/typography`)
- **Conteúdo & Busca:** MDX (`@astrojs/mdx 8.1.x`) + JSON + `Pagefind 1.6.0` (indexação estática no build) + RSS 2.0 + PWA Service Worker
- **Fontes Self-Hosted (OFL `woff2`):** `Archivo Variable` (títulos, 400–900), `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono`
- **Hospedagem & CDN:** Cloudflare Workers Static Assets (`wrangler.jsonc`, `public/_headers`)
- **Testes & Gate Pré-Commit:** ESLint `10.x`, `astro check`, Vitest `5.1.2` (`119` testes), Playwright `1.65.2` + `@axe-core/playwright` (`107` testes E2E + WCAG 2.2 AA nos 3 temas + auditoria LGPD/GDPR), Lighthouse CI (**mobile *throttled*** — `formFactor: mobile` + `throttlingMethod: simulate`, `numberOfRuns: 3`; assertions de LCP/CLS/TBT em `lighthouserc.json`, ver `docs/DEPLOY.md` §6) e Husky `9.1.7`

### Comandos Locais

```sh
npm install
npm run dev       # Servidor de desenvolvimento local
npm run lint      # ESLint + Astro + jsx-a11y
npm run check     # Verificação de tipos e Content Collections (astro check)
npm test          # Suíte unitária e de componentes (Vitest)
npm run build     # Build estático (50 páginas + /rss.xml) + índice Pagefind
npm run preview   # Preview local do build de produção (testa também o PWA /sw.js)
npm run test:e2e  # Suíte E2E + acessibilidade WCAG 2.2 (Playwright + axe-core)
```

---

## Política de Versões, Testes, Privacidade & Segurança

- **Versões estáveis & LTS:** cooldown mínimo de **7 dias** para minor/patch e **90 dias** para novos majors, pinagem exata (`.npmrc`, `package-lock.json`, `npm ci`), Dependabot com cooldown e verificação da cadeia de suprimentos no CI (`npm audit` + `npm audit signatures`).
- **Testes obrigatórios pré-commit:** todo código deve passar por `npm run lint`, `npx astro check` e `npm test` via Husky `pre-commit`, além de 100% da suíte E2E/`axe-core` no CI.
- **Privacidade by Design (LGPD & GDPR):** sem área de membros ou login, zero cookies de rastreamento, fontes 100% self-hosted e vídeos externos em *click-to-load facade*. Progresso de estudo, grifos, anotações e preferências ficam **100% no navegador do leitor** (`localStorage` + `IndexedDB`), com exportação/importação de backup e limpeza em 1 clique.
- **Changelog & Releases:** todo PR de `feat`/`fix` atualiza a seção `[Unreleased]` de [`CHANGELOG.md`](CHANGELOG.md); as releases são cortadas por tag anotada `v0.y.z` + notas automáticas via `.github/workflows/cut-release.yml` (ver [`CONTRIBUTING.md`](CONTRIBUTING.md#3-política-de-changelog-e-releases)).

Detalhes completos em [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md).

---

## Documentação Centralizada (`docs/`)

| Documento | Descrição |
|---|---|
| [`CHANGELOG.md`](CHANGELOG.md) | **Histórico de versões** (Keep a Changelog + SemVer `v0.y.z`) com marcos das fases e seção `[Unreleased]` |
| [`docs/RECONSTRUCAO.md`](docs/RECONSTRUCAO.md) | **Guia de Reconstrução do Site (zero → deploy)**: setup local, estrutura, autoria, build/qualidade e deploy |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Guia de contribuição editorial e técnica, incluindo a **política de Changelog e Releases** |
| [`docs/PRD_PRODUTO.md`](docs/PRD_PRODUTO.md) | **PRD oficial do produto**: personas, matriz **MVP (v1) vs. v2** e rastreabilidade com Issues |
| [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md) | Política de versões estáveis/LTS, testes pré-commit, LGPD/GDPR e curadoria `marxists.org` (`CC BY-SA 4.0`) |
| [`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md) | Direção de Design **Atlas Dialético** (v2.2): paleta WCAG validada, tipografia, layouts, motion e regras técnicas |
| [`docs/design-tokens.json`](docs/design-tokens.json) | Fonte única da verdade dos tokens (3 temas, 6 categorias, tipografia, motion, layout) |
| [`docs/UX-RESEARCH-REPORT.md`](docs/UX-RESEARCH-REPORT.md) | Pesquisa de UX para leitura longa (30min–2h+), benchmarks e padrões de estudo marxista |
| [`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md) | Arquitetura de informação, stack, Cloudflare Workers Static Assets, SEO acadêmico, i18n e sustentabilidade |
| [`docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md) | Handoff da Fase 1 — Fundação Técnica & Design System |
| [`docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md`](docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md) | Handoff da Fase 1.5 — Design UI & Mockups |
| [`docs/handoffs/HANDOFF_FASE_2_CORE_VISUAL.md`](docs/handoffs/HANDOFF_FASE_2_CORE_VISUAL.md) | Handoff da Fase 2 — Core Visual Atlas Dialético & Leitura Longa |
| [`docs/handoffs/HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md`](docs/handoffs/HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md) | Handoff da Fase 3 — Ferramentas de Estudo, Busca, Grafo 3D, Áudio/PWA/RSS & Conteúdo Piloto |
| [`docs/handoffs/HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md`](docs/handoffs/HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md) | Handoff da Fase 4 — WCAG 2.2 AA, SEO Acadêmico, i18n & Lançamento Soft Beta |
| [`docs/handoffs/HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md`](docs/handoffs/HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md) | Handoff da Fase 5 — Auditoria de Qualidade pós-beta (`#34`–`#43`) + incidente P0 busca/CSP × WASM |
| [`docs/handoffs/HANDOFF_FASE_6_RELEASE_E_IMAGENS.md`](docs/handoffs/HANDOFF_FASE_6_RELEASE_E_IMAGENS.md) | Handoff da Fase 6 — Release (`v0.1.0`/`v0.1.1`), imagens responsivas, documentação e previews protegidos |
| [`docs/handoffs/README.md`](docs/handoffs/README.md) | **Índice dos handoffs** de todas as fases do portal |
| [`docs/CHECKLIST_LANCAMENTO_BETA.md`](docs/CHECKLIST_LANCAMENTO_BETA.md) | Checklist operacional de deploy Cloudflare Workers, SSL, Analytics e Search Console |
| [`docs/GUIA_ESCRITORES_E_EDITORES.md`](docs/GUIA_ESCRITORES_E_EDITORES.md) | Guia editorial passo a passo para criação e revisão dos 5 tipos de conteúdo ([PDF](docs/GUIA_ESCRITORES_E_EDITORES.pdf)) |
| [`docs/GUIA_WEBMASTER.md`](docs/GUIA_WEBMASTER.md) | Guia de administração para o Webmaster: menus, seções, categorias, SEO e deploy ([PDF](docs/GUIA_WEBMASTER.pdf)) |
| [`docs/mockups/`](docs/mockups/) | Mockups conceituais aprovados do sistema visual **Atlas Dialético** |

---

## Gestão de Fases & Tarefas (GitHub Milestones & Issues)

- **Fase 0 — Pesquisa, Design & Governança** *(Concluída)*
- **Fase 1 — Fundação Técnica & Design System** *(Concluída)*
- **Fase 1.5 — Design UI em Figma / FigCraft (Pré-Código)** *(Concluída)*
- **Fase 2 — Experiência Atlas Dialético (Core Visual & Leitura)** *(Concluída — Milestone `#3`)*
- **Fase 3 — Ferramentas de Estudo, Conteúdo Piloto & Busca** *(Concluída — Milestone `#4`: `#10`, `#11`, `#12`, `#13`, `#14`, `#21`, `#23`)*
- **Fase 4 — Acessibilidade, SEO, i18n & Lançamento Beta** *(Concluída — Milestone `#5`: `#15`, `#16`, `#17`)*
- **Produção Soft Beta:** `https://estudemarxismo.com.br` *(online via Cloudflare Workers Static Assets + Web Analytics sem cookies)*

---

## Licença

Conteúdo educacional autoral sob **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR)** (compatível com o *ShareAlike* do **Marxists Internet Archive**; textos importados mantêm sua licença de origem — `Domínio Público` ou `CC BY-SA` — com atribuição explícita conforme [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md), Seção 9). Gratuidade radical, sem publicidade.
