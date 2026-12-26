# Estude Marxismo — Atlas Dialético

**estudemarxismo.com.br** — plataforma educacional **livre, gratuita e sem anúncios** dedicada ao estudo do Marxismo em língua portuguesa. Texto longo como protagonista, ferramentas de estudo **100% locais** (foco, anotações, leitura offline) e conteúdo autoral sob **CC BY-SA 4.0**.

<p align="center">
  <a href="https://github.com/estudemarxismo/site/actions/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="CI — GitHub Actions"></a>
  <a href="https://github.com/estudemarxismo/site/actions/workflows/deploy.yml"><img src="https://img.shields.io/badge/Deploy-Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Deploy — Cloudflare Workers"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/vers%C3%A3o-0.6.0-6E6E6E?style=flat-square" alt="Versão"></a>
  <a href="https://estudemarxismo.com.br"><img src="https://img.shields.io/badge/site-no%20ar-2E7D32?style=flat-square&logo=cloudflare&logoColor=white" alt="Site no ar"></a>
  <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR"><img src="https://img.shields.io/badge/licen%C3%A7a-CC%20BY--SA%204.0-EF9421?style=flat-square&logo=creativecommons&logoColor=white" alt="Licença"></a>
  <a href="https://astro.build"><img src="https://img.shields.io/badge/Astro-7.4-FF5D01?style=flat-square&logo=astro&logoColor=white" alt="Astro"></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React"></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript"></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS"></a>
  <a href="https://pagefind.app"><img src="https://img.shields.io/badge/Pagefind-1.6-1F6FEB?style=flat-square" alt="Pagefind"></a>
  <a href="https://developers.cloudflare.com/workers/static-assets/"><img src="https://img.shields.io/badge/Cloudflare%20Workers-Static%20Assets-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers"></a>
</p>

---

## Prévia

Identidade visual atual (**Atlas Dialético / Cinza-Papel**), em produção:

| Home em acordeão espacial | Leitura longa (texto clássico) |
|---|---|
| ![Home — acervo com mini-grafo conceitual](docs/mockups/01-home.png) | ![Página de estudo do Manifesto do Partido Comunista](docs/mockups/02-artigo.png) |

| Glossário crítico | Linha do tempo dialética (ISOTYPE) |
|---|---|
| ![Glossário crítico com verbetes e conexões](docs/mockups/03-glossario.png) | ![Linha do tempo com marcos teóricos e históricos](docs/mockups/04-linha-do-tempo.png) |

<p align="center">
  <img src="docs/mockups/05-mobile.png" alt="Home responsiva no celular" width="45%">
</p>

---

## O que é

O **Estude Marxismo** é uma plataforma de estudo construída para leitura longa e atenta: os textos clássicos ficam no centro da experiência, cercados por índices, glossário, trilhas e ferramentas que ajudam a ler com calma e rigor — sem cadastro, sem anúncios e sem rastreamento.

Todo o conteúdo é autoral ou vem de fontes de domínio público / **CC BY-SA** (Marxists Internet Archive), com atribuição explícita. O acervo é publicado como site estático, funciona offline (PWA) e roda inteiramente no navegador do leitor: o que você grifa, anota e estuda fica só no seu dispositivo.

## Funcionalidades

- **Acervo em MDX** — textos clássicos, análises/guias/perfis e dossiês autorais tipados via Content Collections.
- **Grafo de conhecimento** (`/mapa-do-conhecimento/`) — Mapa do Conhecimento em globo 3D (Canvas 2D 60fps) ligando os itens do acervo, com busca, filtros e **Modo Lista Acessível**.
- **Busca full-text offline** — índice estático **Pagefind** carregado sob demanda (`⌘K` / `Ctrl+K`).
- **PWA / leitura offline** — instalável, Service Worker com fallback `/offline/` e cache dedicado de episódios de áudio.
- **3 temas validados** — `Papel`, `Arquivo Escuro` e `Sépia`, todos em conformidade **WCAG 2.2 AA**.
- **Acessibilidade** — navegação por teclado, foco visível, regiões semânticas e testes automatizados `axe-core` nos três temas.
- **Trilhas e quiz** (`/trilhas/`) — percursos por ritmo/nível com diagnóstico *"Por onde começar?"* e mini-quizzes locais.
- **Glossário crítico** (`/glossario/`) — verbetes com definição direta, desenvolvimento conceitual e conexões automáticas.
- **Linha do tempo ISOTYPE** (`/linha-do-tempo/`) — marcos teóricos × históricos com **Síntese Visual** didática.
- **Ferramentas de leitura** — Modo Foco, Lanterna, narração (Web Speech API), grifos/anotações offline (IndexedDB), citação **ABNT** e impressão limpa.

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | **Astro 7** (SSG, Content Collections, View Transitions) |
| Interatividade | **React 19** Islands, Motion, `@floating-ui/react` |
| Linguagem | **TypeScript 6** (`astro check`, `typescript-eslint`) |
| Estilos | **Tailwind CSS 4** (`@tailwindcss/vite`, `@tailwindcss/typography`) |
| Conteúdo & busca | **MDX** + JSON + **Pagefind** + RSS 2.0 + Service Worker |
| Hospedagem | **Cloudflare Workers** Static Assets (`wrangler.jsonc`) |
| Qualidade | ESLint, Vitest, Playwright + `@axe-core/playwright`, Lighthouse CI, Husky |

## Como rodar

```sh
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # build estático + índice Pagefind
npm run preview   # preview local do build (testa PWA /sw.js)
npm test          # suíte unitária e de componentes (Vitest)
npm run test:e2e  # E2E + acessibilidade WCAG 2.2 (Playwright + axe-core)
```

## Estrutura

```text
src/
├── content/      # Acervo em MDX (textos, análises, glossário, trilhas, timeline)
├── components/   # Componentes Astro + ilhas React
├── layouts/      # Layout base e folha de leitura
├── pages/        # Rotas (inclui RSS, sitemap, offline, mapa do conhecimento)
├── data/         # Dados editoriais estruturados
├── i18n/         # pt-BR (padrão) + fallbacks /es e /en
└── styles/       # Tokens e camada Tailwind
docs/             # Documentação e mockups
public/           # Assets estáticos (fontes, OG, brand)
tests/            # Testes (Vitest)
```

## Pipeline editorial

- **[`docs/GUIA_ESCRITORES_E_EDITORES.md`](docs/GUIA_ESCRITORES_E_EDITORES.md)** — passo a passo para escrever e revisar os tipos de conteúdo ([PDF](docs/GUIA_ESCRITORES_E_EDITORES.pdf)).
- **[`docs/GUIA_WEBMASTER.md`](docs/GUIA_WEBMASTER.md)** — administração de menus, seções, categorias, SEO e deploy ([PDF](docs/GUIA_WEBMASTER.pdf)).
- **[`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md)** — arquitetura de informação, stack e decisões técnicas.
- **[`docs/DESIGN_DIRECTION.md`](docs/DESIGN_DIRECTION.md)** — direção de design **Atlas Dialético** (paleta WCAG, tipografia, motion).

## Documentação

| Documento | Descrição |
|---|---|
| [`CHANGELOG.md`](CHANGELOG.md) | Histórico de versões (Keep a Changelog + SemVer `v0.y.z`) |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Guia de contribuição editorial e técnica |
| [`docs/RECONSTRUCAO.md`](docs/RECONSTRUCAO.md) | Guia de reconstrução do site (zero → deploy) |
| [`docs/ARQUITETURA_CODIGO.md`](docs/ARQUITETURA_CODIGO.md) | Mapa arquitetural do código: pastas, fluxo de dados (Collections → grafo → rotas → ilhas → armazenamento local → busca), módulos de `src/lib/`, ilhas React, estilos, fluxo editorial, testes/CI e deploy |
| [`docs/PRD_PRODUTO.md`](docs/PRD_PRODUTO.md) | PRD oficial: personas, matriz MVP (v1) vs. v2 |
| [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md) | Versões estáveis/LTS, testes pré-commit, LGPD/GDPR e curadoria de fontes |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploy em Cloudflare Workers, SSL, Analytics e Search Console |
| [`docs/handoffs/README.md`](docs/handoffs/README.md) | Índice dos handoffs de todas as fases do portal |

## Licença

Conteúdo educacional autoral sob **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR)**, compatível com o *ShareAlike* do **Marxists Internet Archive** (MIA). Textos importados mantêm sua licença de origem — **Domínio Público** ou **CC BY-SA** — com atribuição explícita conforme [`docs/POLITICA_VERSOES_SEGURANCA.md`](docs/POLITICA_VERSOES_SEGURANCA.md), Seção 9. Gratuidade radical, sem publicidade.
