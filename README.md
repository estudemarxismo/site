# estudemarxismo.com.br — Atlas Dialético

Plataforma educacional **livre, aberta e sem fins lucrativos** dedicada ao estudo profundo do Marxismo — construída com o texto longo como protagonista, design editorial contemporâneo (**Atlas Dialético**) e animações projetadas para **foco, concentração e didática visual**.

---

## Conceito Visual: Atlas Dialético

Inspirado na linguagem de diagramas **ISOTYPE** (criada nos anos 1920 por **Otto Neurath**, economista marxista e pioneiro do design de informação), no rigor do **grid editorial suíço** e no nível de acabamento/motion de referências como `mosbyfiles.com` — mas com identidade 100% autoral:

- **Home & Biblioteca em Acordeão Espacial:** 6 pranchas verticais color-coded (horizontalmente empilhadas no mobile) que se expandem revelando um **grafo interativo de conceitos** e obras por nível (`Iniciante`, `Intermediário`, `Avançado`).
- **Folha de Leitura Longa (19–21px, 680px measure):** `Source Serif 4 Variable` + `Fraunces Variable` + `IBM Plex Sans` + `IBM Plex Mono`, com **3 temas validados WCAG 2.2 AA/AAA** (`Papel`, `Arquivo Escuro`, `Sépia`).
- **Ferramentas & Motion para Foco:** régua cronológica minimalista no topo, minimapa geométrico de traços puros na borda direita, **Modo Foco ("Lanterna de Leitura")**, Glossário e Notas de Rodapé em popover sem perda de scroll, **diagramas ISOTYPE animados passo a passo**, videoaulas em lightbox e anotações offline (IndexedDB).
- **Trilhas de Estudo por Perfil (`/trilhas/`):** jornadas guiadas para **total iniciantes**, **quem tem pouco tempo (15 min/dia)**, **intermediários** e **avançados**, integradas ao progresso local do leitor.
- **Conteúdo Auto-Referenciado & Visão de Grafo (`/mapa-do-conhecimento/`):** relacionamentos semânticos no estilo **Obsidian** (`pré-requisitos`, `próximo tópico natural`, `conceitos-chave`, `relacionados` e **backlinks automáticos**), com **Grafo Local** em cada texto e **Grafo Global interativo** color-coded pelas 6 categorias.
- **Linha do Tempo Dialética:** duas trilhas sincronizadas (`Marcos Teóricos` × `Marcos Históricos`) com explorador visual ISOTYPE.

### Prévia dos Conceitos Aprovados

| Home Escura & Grafo Conceitual | Leitura Longa (Sépia + Foco + Glossário) |
|---|---|
| ![Home Modo Escuro](Docs/mockups/02-home-modo-escuro-grafo.jpg) | ![Leitura Sépia](Docs/mockups/03-leitura-sepia-foco-glossario.jpg) |

| Linha do Tempo & Explorador ISOTYPE | Mobile Responsivo (3 telas) |
|---|---|
| ![Linha do Tempo ISOTYPE](Docs/mockups/04-linha-do-tempo-isotype.jpg) | ![Mobile Responsivo](Docs/mockups/05-mobile-responsivo.jpg) |

---

## Stack Técnica Definitiva (Estável & LTS)

- **Runtime & Tipagem:** Node.js `26 LTS` (fallback `24 LTS`) + TypeScript `6.0.3` (compatível com tooling Astro/ESLint)
- **Framework:** Astro `7.4.14` (SSG, Content Collections via `astro/zod`, View Transitions `<ClientRouter />`, i18n nativo — sem Starlight; `7.5.x` em cooldown)
- **Interatividade & Motion:** React `19.3.1` Islands (`@astrojs/react`) + Motion `14.14.0` (`motion/react`; v15 em cooldown de 90 dias) + `@floating-ui/react 0.27.20`
- **Estilos:** Tailwind CSS `4.3.5` (`@tailwindcss/vite`, `@custom-variant dark/sepia`, `@tailwindcss/typography`)
- **Conteúdo & Busca:** Markdown / MDX (`@astrojs/mdx 8.1.x`) + Git (PR workflow) + Pagefind `1.6.0` (build-time, multilíngue)
- **Mídia & Fontes:** Astro Assets (WebP/AVIF no build) + fontes OFL self-hosted (`woff2`)
- **Hospedagem & CDN:** Cloudflare Workers (Static Assets) via Workers Builds (`wrangler.jsonc`, preview por branch, Cache Rules, custo zero — recomendação oficial Cloudflare no lugar de Pages)
- **Testes & Gate Pré-Commit:** Vitest `5.1.2` + Testing Library + Playwright `1.65.2` (`@axe-core/playwright`) + Husky `9.1.7` (testes obrigatórios antes de qualquer commit)
- **Qualidade & Segurança:** ESLint `10.x` (`npm run lint`), `astro check`, `npm test`, `npm audit`, `axe-core` (WCAG 2.2 AA) e Lighthouse CI

---

## Política de Versões, Testes, Privacidade & Segurança

- **Versões estáveis & LTS:** segurança e compatibilidade acima de novidade — cooldown mínimo de **7 dias** para minor/patch e **90 dias** para novos majors, pinagem exata (`.npmrc`, `package-lock.json`, `npm ci`), Dependabot com cooldown e verificação da cadeia de suprimentos no CI.
- **Testes obrigatórios pré-commit:** todo código implementado deve possuir testes automatizados (unitários, de componentes e E2E/a11y) e **passar em 100% dos testes, `npm run lint` e `npx astro check` antes de cada commit** (imposto via Husky `pre-commit` e CI).
- **Privacidade by Design (LGPD & GDPR):** sem área de membros ou login, zero cookies de rastreamento, fontes 100% self-hosted e vídeos externos em *click-to-load facade*. O **progresso de estudo** ("Continuar de onde parou", capítulos concluídos) e anotações ficam **100% no navegador do leitor** (`localStorage` + `IndexedDB`), com exportação/importação de backup e limpeza em 1 clique.

Detalhes completos e tabela de versões aprovadas em [`Docs/POLITICA_VERSOES_SEGURANCA.md`](Docs/POLITICA_VERSOES_SEGURANCA.md).

---

## Documentação Centralizada (`Docs/`)

| Documento | Descrição |
|---|---|
| [`Docs/PRD_PRODUTO.md`](Docs/PRD_PRODUTO.md) | **PRD oficial do produto**: personas, matriz completa de recursos **MVP (v1) vs. v2** e rastreabilidade com Issues |
| [`Docs/POLITICA_VERSOES_SEGURANCA.md`](Docs/POLITICA_VERSOES_SEGURANCA.md) | Política oficial de versões estáveis/LTS, testes pré-commit, LGPD/GDPR e curadoria `marxists.org` (`CC BY-SA 4.0`) |
| [`Docs/DESIGN_DIRECTION.md`](Docs/DESIGN_DIRECTION.md) | Direção de Design **Atlas Dialético** (v2.2): paleta WCAG validada, tipografia, layouts, coreografia de motion e regras técnicas |
| [`Docs/design-tokens.json`](Docs/design-tokens.json) | Fonte única da verdade dos tokens (3 temas, 6 categorias, tipografia 19–21px, motion, layout) |
| [`Docs/UX-RESEARCH-REPORT.md`](Docs/UX-RESEARCH-REPORT.md) | Pesquisa de UX para leitura longa (30min–2h+), benchmarks e padrões de estudo marxista |
| [`Docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](Docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md) | Arquitetura de informação, stack, Cloudflare Workers Static Assets, SEO acadêmico, i18n e sustentabilidade |
| [`Docs/HANDOFF.md`](Docs/HANDOFF.md) | Resumo executivo, decisões consolidadas, lições aprendidas e plano de implementação |
| [`Docs/report_output.json`](Docs/report_output.json) | Sumário estruturado (JSON) da pesquisa e stack recomendada |
| [`Docs/mockups/`](Docs/mockups/) | Mockups conceituais aprovados do sistema visual **Atlas Dialético** |

---

## Gestão de Fases & Tarefas (GitHub Milestones & Issues)

O planejamento executivo do projeto é gerenciado diretamente neste repositório via **Milestones** (Fases) e **Issues** (Etapas/Tarefas):

- **Fase 0 — Pesquisa, Design & Governança** *(Concluída)*
- **Fase 1 — Fundação Técnica & Design System** *(Scaffold Astro 7.4 + Tailwind 4.3 + React 19.3 + Motion 14 + TS 6.0 + Tokens + Fontes + CI/Workers Static Assets)*
- **Fase 1.5 — Design UI em Figma / FigCraft (Pré-Código)** *(Gate obrigatório antes da UI em código: Design System/Variables, protótipo Desktop/Tablet/Mobile nos 3 temas, diagramas ISOTYPE e Sign-Off)*
- **Fase 2 — Experiência Atlas Dialético (Core Visual & Leitura)** *(Implementação em código após Sign-Off do Figma/FigCraft: Home Acordeão + Grafo, Folha de Estudo, 3 Temas, Modo Foco, Glossário/Footnotes, Diagramas ISOTYPE, Mobile)*
- **Fase 3 — Ferramentas de Estudo, Conteúdo Piloto & Busca** *(Content Collections, Pagefind, Linha do Tempo Dialética, Anotações Offline, 10 Textos Piloto)*
- **Fase 4 — Acessibilidade, SEO, i18n & Lançamento Beta** *(WCAG 2.2 AA, JSON-LD, estrutura ES/EN, domínio em produção, sustentabilidade)*

Consulte as abas **Milestones** e **Issues** deste repositório para acompanhar o andamento detalhado de cada etapa.

---

## Licença

Conteúdo educacional autoral sob **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt_BR)** (compatível com o *ShareAlike* do **Marxists Internet Archive**; textos importados mantêm sua licença de origem — `Domínio Público` ou `CC BY-SA` — com atribuição explícita conforme [`Docs/POLITICA_VERSOES_SEGURANCA.md`](Docs/POLITICA_VERSOES_SEGURANCA.md), Seção 9). Gratuidade radical, sem publicidade.
