# Documento de Handoff — estudemarxismo.com.br

**Projeto:** estudemarxismo.com.br — plataforma livre de estudo sobre Marxismo  
**Versão:** 2.2 (Identidade **Atlas Dialético** + Política LTS/Segurança)  
**Fase concluída:** Fase 0 (Pesquisa, Auditoria v2.0, Direção Visual **Atlas Dialético**, Política LTS & Setup GitHub)  
**Próxima fase:** Fase 1 (Fundação Técnica & Design System — ver Milestones/Issues em `opedropontes/estudemarxismo`)  
**Repositório GitHub:** `https://github.com/opedropontes/estudemarxismo`  
**Data do documento:** 12/12/2026  

> Este documento consolida a visão do projeto, a stack definitiva, as decisões técnicas e de design unificadas, as lições aprendidas de experimentos anteriores (para evitar reincidência de bugs) e os próximos passos rumo à implementação.

---

## 1. Descrição do Projeto

### 1.1 O que é

**estudemarxismo.com.br** é uma plataforma educacional livre dedicada ao estudo do Marxismo. O conteúdo é **majoritariamente textual** (obras clássicas, trilhas guiadas, glossário, linha do tempo e análises), com apoio orgânico de imagens, vídeos e diagramas/animações didáticas. Como o texto é o protagonista, o design precisa ser **bonito, responsivo e digno de premiação**, sustentando sessões longas de estudo (30min–2h+) sem cansaço visual, com transições e animações pensadas para **auxiliar a concentração e o foco**.

### 1.2 Público-alvo (em ordem de prioridade)

1. **Estudantes** — quem está começando ou cursando; precisa de trilha guiada ("por onde começar"), glossário contextual e progressão clara.
2. **Militantes** — quem já lê; precisa de acervo organizado, busca rápida, anotações offline e análises atuais.
3. **Curiosos** — quem chega via busca ou indicação; precisa de acolhimento visual imediato e linguagem clara.

### 1.3 Domínio, Idioma e Hospedagem

- **Domínio:** `estudemarxismo.com.br` (registrado, DNS Cloudflare).
- **Idioma:** **PT-BR primeiro** (MVP), com arquitetura preparada para **ES** e **EN** (Astro i18n nativo com fallback).
- **Hospedagem & CDN:** **Cloudflare Workers (Static Assets)** (Free Plan) — recomendação oficial da Cloudflare para novos projetos (em vez de Cloudflare Pages, mantido apenas para projetos existentes). Deploy automático via **GitHub Actions** (`wrangler.jsonc` com `"assets": { "directory": "./dist" }`, disparado por `workflow_run` do CI somente com CI verde), CDN global, SSL Full Strict, Cache Rules, Brotli, Early Hints e WAF, com **custo zero** e sem manutenção de servidor Linux/Nginx. Modelo de deploy e operação (kill-switch, rollback, previews): [`docs/DEPLOY.md`](./DEPLOY.md).

### 1.4 Identidade Visual & Referências

- **Conceito Autoral Escolhido — "Atlas Dialético":** Cartografia de Ideias + Grid Editorial Suíço + linguagem visual **ISOTYPE** (Otto Neurath). Home em acordeão espacial de 6 pranchas com grafo interativo de conceitos; leitura longa com régua cronológica no topo, diagramas ISOTYPE animados passo a passo, minimapa geométrico de traços e Modo Foco "Lanterna de Leitura". Mockups em [`docs/mockups/`](./mockups/).
- **[mosbyfiles.com](https://www.mosbyfiles.com/):** referência de barra de qualidade estética, organização visual e ritmo de motion (inspiração de acabamento, sem copiar a metáfora de pastas/fichário).
- **marxists.org (MIA):** arquitetura de informação multi-eixo (autor / tema / período + glossário + seção estudantes).
- **Zinn Education Project:** taxonomia pedagógica (tema × período × nível × formato).
- **Jacobin:** design editorial contemporâneo sem estereótipos visuais.

### 1.5 Fases do Projeto (Gerenciadas via GitHub Milestones & Issues)

| Fase (Milestone) | Descrição | Status |
|---|---|---|
| **Fase 0 — Pesquisa, Design & Governança** | Benchmarks, auditoria v2.0, identidade **Atlas Dialético**, mockups, setup GitHub | ✅ Concluída |
| **Fase 1 — Fundação Técnica & Design System** | Scaffold Astro 7.4 + Tailwind 4.3 + React 19.3 + Motion 14 + TS 6.0 (versões estáveis/LTS conforme [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)), tokens WCAG 2.2, fontes self-hosted, ESLint e deploy Cloudflare Workers Static Assets | ⏳ Próxima |
| **Fase 1.5 — Design UI em Figma / FigCraft (Pré-Código)** | **Gate obrigatório antes da UI em código:** Design System/Variables (3 temas + 6 categorias), biblioteca de componentes, telas Desktop/Tablet/Mobile, diagramas ISOTYPE e Sign-Off final | 📋 Planejada |
| **Fase 2 — Core Visual Atlas Dialético & Leitura** | Implementação em código (após Sign-Off da Fase 1.5): Home Acordeão + Grafo, Folha de Estudo (3 temas, Modo Foco Lanterna, Glossário/Footnotes, Minimapa, ISOTYPE, Media Lightbox) e Mobile | 📋 Planejada |
| **Fase 3 — Ferramentas de Estudo, Busca & Conteúdo** | Content Collections (Zod), Pagefind (`⌘K`), Linha do Tempo Dialética, Anotações Offline (IndexedDB) e 10 textos piloto | 📋 Planejada |
| **Fase 4 — Acessibilidade, SEO, i18n & Beta** | Auditoria WCAG 2.2 AA (`axe-core` + Lighthouse CI), SEO/JSON-LD, estrutura ES/EN, domínio `estudemarxismo.com.br` e sustentabilidade | 📋 Planejada |

> **Nota de transparência sobre artefatos anteriores:** a pasta `estudemarxismo-poc/` mencionada na v1.0 deste documento **não está presente** no workspace atual. Por isso, a Fase 3 partirá de um **scaffold limpo** diretamente sobre a especificação v2.0 corrigida, preservando todas as lições técnicas registradas na Seção 4.

---

## 2. Stack Técnica Definitiva (v2.2 — Estável/LTS)

> Política completa de versões, cooldowns (7 dias minor/patch, 90 dias major) e pinagem: [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md).

| Camada | Tecnologia & Versão Aprovada | Papel |
|---|---|---|
| **Runtime** | **Node.js 26 LTS** (`26.14.0`; fallback `24 LTS`) | Runtime Active LTS (EOL 30/04/2029); `.node-version = 26` |
| **Framework Principal** | **Astro `7.4.14`** *(pin exato, sem Starlight)* | Geração estática (SSG), Content Collections (`astro/zod`), View Transitions (`<ClientRouter />`), i18n nativo (`7.5.x` em cooldown até 18/12/2026) |
| **Linguagem / Tipagem** | **TypeScript `6.0.3`** | Compatível com `@astrojs/check` e `typescript-eslint` (TS 7 incompatível) |
| **UI Interativa (Islands)** | **React `19.3.1`** (`@astrojs/react`) | Hidratação seletiva apenas onde há interatividade rica (acordeão, grafo, popovers, anotações, timeline, lightbox, diagramas) |
| **Estilização** | **Tailwind CSS `4.3.5`** (`@tailwindcss/vite` + `@tailwindcss/typography 0.5.x`) | CSS-first (`@theme`), variantes `@custom-variant dark` e `sepia`, design tokens unificados |
| **Motion & Transições** | **Motion `14.14.0`** (`motion/react`) + **Astro View Transitions** | Acordeão espacial, grafo, Modo Foco animado, lightbox e diagramas ISOTYPE (`15.x` proibida até ≥ 04/03/2027) |
| **Popovers / Tooltips** | **`@floating-ui/react 0.27.20`** *(pin exato)* | Posicionamento inteligente para Glossário inline e Notas de Rodapé popup |
| **Ícones** | **Lucide** (`lucide-react` / `lucide-astro`) + SVGs editoriais | UI consistente (`2px` stroke) + elementos arquivísticos autorais |
| **Conteúdo / CMS** | **Markdown / MDX (`@astrojs/mdx 8.1.x`) + Git (GitHub)** | Versionamento nativo, PR workflow, validação via `astro/zod` em build-time |
| **Busca** | **Pagefind `1.6.0`** | Busca full-text multilíngue gerada no build, client-side, zero custo |
| **Imagens** | **Astro Assets** | Otimização WebP/AVIF em build-time (sem depender de Cloudflare Polish) |
| **Fontes** | **OFL Self-Hosted (`woff2`)** | `Archivo Variable`, `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono` |
| **Analytics** | **Cloudflare Web Analytics** *(ou Umami futuro)* | Sem cookies, LGPD compliant, custo zero |
| **Hospedagem & Deploy** | **Cloudflare Workers (Static Assets)** + **GitHub Actions** | Output estático (`./dist`) via `wrangler.jsonc` (Wrangler `4.174.0`, pin exato; CLI `cf` beta proibido), deploy via `workflow_run` do CI (só com CI verde), CDN global, SSL Full Strict, Cache Rules. Modelo completo: [`docs/DEPLOY.md`](./DEPLOY.md) |
| **Testes & Gate Pré-Commit** | **Vitest `5.1.2`** + **Testing Library** + **Playwright `1.65.2`** (`@axe-core/playwright`) + **Husky `9.1.7`** | Todo código deve ter testes; hook `pre-commit` exige `lint`, `astro check` e `npm test` verdes antes de qualquer commit |
| **Qualidade / CI** | **ESLint `10.x` (`npm run lint`) + `astro check` + `npm test` + `test:e2e` + `npm audit` + Lighthouse CI** | Garantia contínua de qualidade de código, cobertura funcional, cadeia de suprimentos, performance e WCAG 2.2 AA |

### Arquitetura de Deploy

```text
GitHub (repo + CI: lint/check/audit/a11y) ──▶ GitHub Actions (workflow_run só com CI verde: astro build + pagefind) ──▶ Cloudflare Workers Static Assets + Edge CDN (estudemarxismo.com.br)
```

---

## 3. Decisões Consolidadas (Fonte Única da Verdade)

1. **Astro 7 + React Islands (sem Starlight):** combina texto estático super leve e SEO impecável com o ecossistema React + Motion para interações premiáveis; Starlight foi descartado por engessar a estética autoral.
2. **Identidade Autoral "Atlas Dialético":** Grid Editorial Suíço + 6 pranchas em acordeão espacial com grafo interativo de conceitos na Home/Biblioteca → folha de leitura limpa com régua cronológica, diagramas didáticos ISOTYPE (Otto Neurath) e minimapa geométrico de traços puros na borda direita.
3. **Tipografia de Leitura Longa (19–21px):** `Source Serif 4 Variable` em `19px` (mobile) → `21px` (desktop), `line-height: 1.65`, medida `680px` (`42.5rem`), combinada com `Archivo Variable` (títulos 900/800), `IBM Plex Sans` (UI/pastas) e `IBM Plex Mono` (metadados/referências).
4. **Vermelho Editorial Acessível + 3 Temas + 6 Categorias (WCAG 2.2 AA/AAA validado):**
   - **Papel (Claro):** fundo `#fffcf9`, tinta `#1a1918` (17.17:1 AAA), accent `#c41e3a` (5.72:1 AA).
   - **Arquivo (Escuro):** fundo `#100f0a`, tinta `#f5f0eb` (16.94:1 AAA), accent `#e85d75` (5.71:1 AA).
   - **Sépia:** fundo `#fbf5e6`, tinta `#2c241b` (14.04:1 AAA), accent `#a81831` (6.80:1 AA).
   - **6 Categorias color-coded** validadas >= AA nos 3 modos (`#b91c2e`, `#1e40af`, `#eab308`/`#925408`, `#0c6b58`, `#581e70`, `#b53a14`).
5. **Coreografia de Motion para Foco:** transições espaciais de rota (`<ClientRouter />`), Modo Foco animado com opção de destaque de parágrafo ("Lanterna de Leitura"), Glossário e Footnotes em popover sem perda de scroll, e `MediaLightbox` para vídeos/imagens/diagramas.
6. **Cloudflare Workers (Static Assets) com deploy via GitHub Actions, em vez de Cloudflare Pages ou VPS Oracle manual:** segue a orientação oficial atual da Cloudflare (Workers Static Assets para novos projetos; Pages apenas para manter deploys existentes), mantendo custo zero, deploy atômico, rollback instantâneo e zero manutenção de Ubuntu/Nginx/SSH (VPS fica reservada apenas como opção futura caso surja necessidade de backend dedicado). O deploy é disparado por **GitHub Actions** (`workflow_run` do CI, só com CI verde) — o modelo anterior de **Workers Builds** foi descontinuado. Previews de PR ainda **não implementados** (ver [`docs/DEPLOY.md`](./DEPLOY.md) e ADR-0003 no CMS).
7. **Sustentabilidade sem fins lucrativos:** gratuidade radical, zero publicidade, estrutura sugerida de associação civil + OpenCollective (com ressalva jurídica correta de que dedutibilidade fiscal depende de mecanismos legais específicos, não sendo automática).
8. **Segurança e estabilidade acima de novidade:** adoção exclusiva de versões estáveis/LTS (Node 26 LTS, TypeScript 6.0.3, Motion 14.14.x, Astro 7.4.14), cooldown obrigatório (7 dias minor/patch, 90 dias major), pinagem exata (`.npmrc`, `package-lock.json`, `npm ci`) e verificação contínua da cadeia de suprimentos (ver [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)).
9. **Testes obrigatórios antes de cada commit e sincronização imediata com o GitHub:** todo código implementado deve ter testes automatizados (unitários/componentes com Vitest + Testing Library e E2E/acessibilidade com Playwright + axe-core), protegidos por hook `pre-commit` (Husky) que impede commits se qualquer teste, lint ou checagem de tipos falhar, seguido de `git push` imediato a cada commit.
10. **Privacidade by Design (LGPD/GDPR) & Progresso Local-First:** sem área de membros, sem login, sem cookies de rastreamento, fontes 100% self-hosted e vídeos externos em *click-to-load facade* (`youtube-nocookie.com`). O progresso de estudo ("Continuar de onde parou", capítulos/trilhas concluídos) e anotações são salvos **exclusivamente no navegador do leitor** (`localStorage` + `IndexedDB`), com exportação/importação de backup JSON/MD e limpeza de dados em 1 clique.
11. **Trilhas de Estudo por Perfil & Grafo de Conhecimento Auto-Referenciado (estilo Obsidian):** trilhas segmentadas por perfil e tempo disponível (total iniciante, pouco tempo / 15 min por dia, intermediária, avançada) + conteúdo 100% interligado via frontmatter (`pre_requisitos`, `proximo_topico`, `conceitos_chave`, `relacionados`), backlinks automáticos em build-time, validação de integridade referencial em testes e **Visão de Grafo Local e Global (`/mapa-do-conhecimento/`)** integrada ao progresso local do leitor.
12. **Curadoria `marxists.org` (MIA) & Licença `CC BY-SA 4.0`:** adoção de **`CC BY-SA 4.0`** (100% compatível com o *ShareAlike* de traduções/transcrições de voluntários do MIA), triagem obrigatória por documento respeitando a LDA brasileira para traduções (70 anos após a morte do tradutor), proibição de copiar obras com copyright de terceiros (usar guia autoral + link externo) e bloco automático de atribuição/procedência validado via `astro/zod` (ver [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md), Seção 9).

---

## 4. Lições Aprendidas & Armadilhas Prevenidas (Checklist Técnico)

Erros encontrados tanto em testes anteriores quanto na auditoria v2.0 — **não repetir na Fase 3**:

| Armadilha | Prevenção Obrigatória na Fase 3 |
|---|---|
| **Tailwind 4 `dark:`/`sepia:` ignorando toggle manual** | Declarar `@custom-variant dark (&:where(.dark, .dark *));` e `@custom-variant sepia (&:where(.sepia, .sepia *));` no `global.css`. |
| **Dupla inversão de cores no `.dark`** | Nunca inverter escalas numéricas base dentro de `.dark`; sobrescrever apenas tokens semânticos (`--color-bg`, `--color-ink`, `--color-accent`). |
| **Scoping do Astro quebrando seletores de tema** | Em `<style>` de arquivos `.astro`, envolver classes globais de estado em `:global(.dark)`, `:global(.sepia)`, `:global(.focus-mode)`. |
| **CSS não empacotado em página** | Importar `../styles/global.css` diretamente no `BaseLayout.astro` (layout raiz). |
| **Contraste WCAG estimado "no olho"** | Validar todo novo par de cor via fórmula W3C + `axe-core` no CI (o laranja `#e8801a` da v1.0 tinha 2.67:1 real e foi substituído). |
| **Sintaxe inválida em snippets v1.0** | Usar `<Tag ...>` (não `<{Tag}>`), `.footnotes` (não `:where(footnotes)`), `color-mix()` para opacidades de CSS vars, `outline` em vez de `ring:` em CSS puro, e `useId()` para IDs únicos em tooltips/popovers repetidos. |
| **Divisão por zero na ProgressBar** | Proteger cálculo quando `docHeight <= 0` e calcular progresso relativo ao `<article>`. |
| **Recursos inexistentes no Cloudflare Free** | Não contar com `Cloudflare Polish` (pago), `Auto Minify` (descontinuado) ou `Page Rules` (usar `Cache Rules` + `Astro Assets`). |
| **Sobreposição de colagem no mobile (`375px`)** | Manter imagens e cards multimídia no fluxo normal em telas estreitas, nunca sobrepondo parágrafos. |
| **Versões recentes incompatíveis & Pages legado** | Seguir [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md): manter **TypeScript 6.0.3** (TS 7 quebra `@astrojs/check` e `typescript-eslint`), **Motion 14.14.x** (v15 tem apenas 8 dias), **Astro 7.4.14** (7.5.x em cooldown) e usar **Cloudflare Workers (Static Assets)** em vez de Pages para novos projetos. |

---

## 5. Próximos Passos (Fase 3 — Scaffold & MVP)

1. **Aprovação desta documentação v2.2** e da Política LTS/Segurança pelo Pedro.
2. **Semana 1 — Fundação & Visual Core:**
   - Inicializar repositório Astro `7.4.14` + Tailwind `4.3.5` + React `19.3.1` + Motion `14.14.0` + TypeScript `6.0.3` + ESLint `10.x` (com `.npmrc` pinado e `.node-version = 26`).
   - Baixar e configurar fontes self-hosted (`Archivo Variable`, `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono`).
   - Implementar `global.css` e `prose.css` a partir de `design-tokens.json` v2.2.
   - Construir a **Home (`AtlasAccordionHome.tsx`)** e uma **página de leitura completa (`ReadingLayout.astro`)** com texto piloto real (ex.: introdução à *Mais-Valia* ou *Manifesto Comunista*), testando os 3 temas, Modo Foco "Lanterna de Leitura", Glossário/Footnotes popup, diagramas ISOTYPE, Media Lightbox e responsividade desktop/mobile.
3. **Semana 2 — Conteúdo, Busca & Ferramentas de Estudo:**
   - Configurar Content Collections (`astro/zod`) para `textos`, `cursos`, `glossario`, `analises`.
   - Integrar Pagefind (`Cmd/Ctrl + K`), anotações offline (IndexedDB + export MD/JSON) e Linha do Tempo Dialética.
   - Publicar 10 textos-piloto + páginas institucionais (`Sobre`, `Apoie`, `Por onde começar`, `Acessibilidade`).
4. **Semana 3 — Qualidade, SEO & Deploy:**
   - Configurar estrutura i18n (PT-BR ativo, pronto para ES/EN), sitemap, `robots.txt`, JSON-LD e Open Graph.
   - Rodar auditoria `npm run lint`, `astro check`, `npm audit`, `axe-core` (WCAG 2.2 AA) e Lighthouse CI.
   - Publicar em produção via **Cloudflare Workers (Static Assets)** no domínio `estudemarxismo.com.br`.

---

## 6. Mapa de Documentação (`docs/`)

Todos os arquivos abaixo estão sincronizados na **versão 2.0** em `C:\Users\pspon\Desktop\20-Areas\Dev-Workspace\estudemarxismo.com.br\Docs\`:

| Artefato | Arquivo | Papel |
|---|---|---|
| **PRD de Produto (MVP vs. v2)** | [`docs/PRD_PRODUTO.md`](./PRD_PRODUTO.md) | Personas, matriz completa de recursos MVP vs. v2 (leitura, trilhas, grafo, áudio, PWA, RSS) e rastreabilidade |
| **Política de Versões & Segurança** | [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) | Regras de versões estáveis/LTS, testes pré-commit, LGPD/GDPR e curadoria `marxists.org` (`CC BY-SA 4.0`) |
| **Tokens Canônicos** | [`docs/design-tokens.json`](./design-tokens.json) | Fonte única da verdade (3 temas, 6 categorias WCAG AA/AAA, tipografia 19–21px, motion, layout) |
| **Direção de Design & Motion** | [`docs/DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) | Identidade **Atlas Dialético**, coreografia de foco, componentes, Tailwind 4 corrigido |
| **Pesquisa de UX** | [`docs/UX-RESEARCH-REPORT.md`](./UX-RESEARCH-REPORT.md) | Fundamentos de leitura longa, benchmarks, padrões marxistas de estudo e acessibilidade |
| **Pesquisa Técnica & Arquitetura** | [`docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](./RELATORIO_PESQUISA_ESTUDEMARXISMO.md) | IA, stack Astro + React Islands, Cloudflare Workers Static Assets, SEO acadêmico, i18n e sustentabilidade |
| **Sumário Estruturado** | [`docs/report_output.json`](./report_output.json) | Resumo JSON dos achados e stack recomendada |
| **Deploy & Operação (fonte única)** | [`docs/DEPLOY.md`](./DEPLOY.md) | Modelo oficial de deploy (GitHub Actions → Cloudflare Workers): pipeline, kill-switch, secrets/vars, rollback, previews e troubleshooting |
| **Mockups Aprovados** | [`docs/mockups/`](./mockups/) | 5 mockups conceituais do sistema visual **Atlas Dialético** (Desktop Claro/Escuro/Sépia, Timeline ISOTYPE e Mobile) |
