# Documento de Handoff — estudemarxismo.com.br

**Projeto:** estudemarxismo.com.br — plataforma livre de estudo sobre Marxismo  
**Versão:** 2.1 (Identidade **Atlas Dialético** Aprovada + Gestão GitHub)  
**Fase concluída:** Fase 0 (Pesquisa, Auditoria v2.0, Direção Visual **Atlas Dialético** & Setup GitHub)  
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
- **Hospedagem & CDN:** **Cloudflare Pages** (Free Plan) — deploy automático direto do Git com preview de PRs, CDN global, SSL Full Strict, Cache Rules, Brotli, Early Hints e WAF, com **custo zero** e sem manutenção de servidor Linux/Nginx.

### 1.4 Identidade Visual & Referências
- **Conceito Autoral Escolhido — "Atlas Dialético":** Cartografia de Ideias + Grid Editorial Suíço + linguagem visual **ISOTYPE** (Otto Neurath). Home em acordeão espacial de 6 pranchas com grafo interativo de conceitos; leitura longa com régua cronológica no topo, diagramas ISOTYPE animados passo a passo, minimapa geométrico de traços e Modo Foco "Lanterna de Leitura". Mockups em [`Docs/mockups/`](./mockups/).
- **[mosbyfiles.com](https://www.mosbyfiles.com/):** referência de barra de qualidade estética, organização visual e ritmo de motion (inspiração de acabamento, sem copiar a metáfora de pastas/fichário).
- **marxists.org (MIA):** arquitetura de informação multi-eixo (autor / tema / período + glossário + seção estudantes).
- **Zinn Education Project:** taxonomia pedagógica (tema × período × nível × formato).
- **Jacobin:** design editorial contemporâneo sem estereótipos visuais.

### 1.5 Fases do Projeto (Gerenciadas via GitHub Milestones & Issues)
| Fase (Milestone) | Descrição | Status |
|---|---|---|
| **Fase 0 — Pesquisa, Design & Governança** | Benchmarks, auditoria v2.0, identidade **Atlas Dialético**, mockups, setup GitHub | ✅ Concluída |
| **Fase 1 — Fundação Técnica & Design System** | Scaffold Astro 7 + Tailwind 4 + React Islands + Motion, fontes self-hosted, tokens WCAG 2.2, CI e deploy Cloudflare Pages | ⏳ Próxima |
| **Fase 2 — Core Visual Atlas Dialético & Leitura** | Home Acordeão + Grafo, Folha de Estudo (3 temas, Modo Foco Lanterna, Glossário/Footnotes, Minimapa, ISOTYPE, Media Lightbox) e Mobile | 📋 Planejada |
| **Fase 3 — Ferramentas de Estudo, Busca & Conteúdo** | Content Collections (Zod), Pagefind (`⌘K`), Linha do Tempo Dialética, Anotações Offline (IndexedDB) e 10 textos piloto | 📋 Planejada |
| **Fase 4 — Acessibilidade, SEO, i18n & Beta** | Auditoria WCAG 2.2 AA (`axe-core` + Lighthouse CI), SEO/JSON-LD, estrutura ES/EN, domínio `estudemarxismo.com.br` e sustentabilidade | 📋 Planejada |

> **Nota de transparência sobre artefatos anteriores:** a pasta `estudemarxismo-poc/` mencionada na v1.0 deste documento **não está presente** no workspace atual. Por isso, a Fase 3 partirá de um **scaffold limpo** diretamente sobre a especificação v2.0 corrigida, preservando todas as lições técnicas registradas na Seção 4.

---

## 2. Stack Técnica Definitiva (v2.0)

| Camada | Tecnologia | Papel |
|---|---|---|
| **Framework Principal** | **Astro 7.x** *(sem Starlight)* | Geração estática (SSG), Content Collections com Zod, View Transitions (`<ClientRouter />`), i18n nativo — texto corrido entregue em HTML puro |
| **UI Interativa (Islands)** | **React 19** (`@astrojs/react`) | Hidratação seletiva apenas onde há interatividade rica (pastas 3D, gavetas, popovers, anotações, timeline, lightbox, diagramas) |
| **Estilização** | **Tailwind CSS 4.x** (`@tailwindcss/vite` + `@tailwindcss/typography`) | CSS-first (`@theme`), variantes `@custom-variant dark` e `sepia`, design tokens unificados |
| **Motion & Transições** | **Motion (`motion/react`)** + **Astro View Transitions** + **CSS 3D / Scroll-Driven** | Física das pastas 3D, transições espaciais pasta → folha, Modo Foco animado, lightbox e diagramas didáticos (com `prefers-reduced-motion`) |
| **Popovers / Tooltips** | **`@floating-ui/react`** | Posicionamento inteligente para Glossário inline e Notas de Rodapé popup |
| **Ícones** | **Lucide** (`lucide-react` / `lucide-astro`) + SVGs editoriais | UI consistente (`2px` stroke) + elementos arquivísticos autorais |
| **Conteúdo / CMS** | **Markdown / MDX + Git (GitHub)** | Versionamento nativo, PR workflow, validação Zod em build-time |
| **Busca** | **Pagefind** | Busca full-text multilíngue gerada no build, client-side, zero custo |
| **Imagens** | **Astro Assets** | Otimização WebP/AVIF em build-time (sem depender de Cloudflare Polish) |
| **Fontes** | **OFL Self-Hosted (`woff2`)** | `Fraunces Variable`, `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono` |
| **Analytics** | **Cloudflare Web Analytics** *(ou Umami futuro)* | Sem cookies, LGPD compliant, custo zero |
| **Hospedagem & Deploy** | **Cloudflare Pages** | CI/CD automático via Git, PR previews, CDN global, SSL Full Strict, Cache Rules |
| **Qualidade / CI** | **ESLint (`npm run lint`) + `astro check` + `axe-core` + Lighthouse CI** | Garantia contínua de qualidade de código, tipos, performance e WCAG 2.2 AA |

### Arquitetura de Deploy
```text
GitHub (repo + CI: lint/check/a11y) ──▶ Cloudflare Pages (astro build + pagefind) ──▶ Cloudflare Edge CDN (estudemarxismo.com.br)
```

---

## 3. Decisões Consolidadas (Fonte Única da Verdade)

1. **Astro 7 + React Islands (sem Starlight):** combina texto estático super leve e SEO impecável com o ecossistema React + Motion para interações premiáveis; Starlight foi descartado por engessar a estética autoral.
2. **Identidade Autoral "Atlas Dialético":** Grid Editorial Suíço + 6 pranchas em acordeão espacial com grafo interativo de conceitos na Home/Biblioteca → folha de leitura limpa com régua cronológica, diagramas didáticos ISOTYPE (Otto Neurath) e minimapa geométrico de traços puros na borda direita.
3. **Tipografia de Leitura Longa (19–21px):** `Source Serif 4 Variable` em `19px` (mobile) → `21px` (desktop), `line-height: 1.65`, medida `680px` (`42.5rem`), combinada com `Fraunces Variable` (display/drop caps), `IBM Plex Sans` (UI/pastas) e `IBM Plex Mono` (metadados/referências).
4. **Vermelho Editorial Acessível + 3 Temas + 6 Categorias (WCAG 2.2 AA/AAA validado):**
   - **Papel (Claro):** fundo `#fffcf9`, tinta `#1a1918` (17.17:1 AAA), accent `#c41e3a` (5.72:1 AA).
   - **Arquivo (Escuro):** fundo `#100f0a`, tinta `#f5f0eb` (16.94:1 AAA), accent `#e85d75` (5.71:1 AA).
   - **Sépia:** fundo `#fbf5e6`, tinta `#2c241b` (14.04:1 AAA), accent `#a81831` (6.80:1 AA).
   - **6 Categorias color-coded** validadas >= AA nos 3 modos (`#b91c2e`, `#1e40af`, `#eab308`/`#925408`, `#0c6b58`, `#581e70`, `#b53a14`).
5. **Coreografia de Motion para Foco:** transições espaciais de rota (`<ClientRouter />`), Modo Foco animado com opção de destaque de parágrafo ("Lanterna de Leitura"), Glossário e Footnotes em popover sem perda de scroll, e `MediaLightbox` para vídeos/imagens/diagramas.
6. **Cloudflare Pages em vez de VPS Oracle manual:** custo zero igual, porém com deploy atômico, preview por PR, rollback instantâneo e zero manutenção de Ubuntu/Nginx/SSH (VPS fica reservada apenas como opção futura caso surja necessidade de backend dedicado).
7. **Sustentabilidade sem fins lucrativos:** gratuidade radical, zero publicidade, estrutura sugerida de associação civil + OpenCollective (com ressalva jurídica correta de que dedutibilidade fiscal depende de mecanismos legais específicos, não sendo automática).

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

---

## 5. Próximos Passos (Fase 3 — Scaffold & MVP)

1. **Aprovação desta documentação v2.0** pelo Pedro.
2. **Semana 1 — Fundação & Visual Core:**
   - Inicializar repositório Astro 7 + Tailwind 4 + `@astrojs/react` + `motion` + `@floating-ui/react` + ESLint (`npm run lint`).
   - Baixar e configurar fontes self-hosted (`Fraunces Variable`, `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono`).
   - Implementar `global.css`, `prose.css`, `textures.css` a partir de `design-tokens.json` v2.0.
   - Construir a **Home (`FolderStack3D.tsx`)** e uma **página de leitura completa (`ReadingLayout.astro`)** com texto piloto real (ex.: introdução à *Mais-Valia* ou *Manifesto Comunista*), testando os 3 temas, abas laterais, Modo Foco, Glossário/Footnotes popup, Media Lightbox e responsividade desktop/mobile.
3. **Semana 2 — Conteúdo, Busca & Ferramentas de Estudo:**
   - Configurar Content Collections (Zod) para `textos`, `cursos`, `glossario`, `analises`.
   - Integrar Pagefind (`Cmd/Ctrl + K`), anotações offline (IndexedDB + export MD/JSON) e Linha do Tempo interativa.
   - Publicar 10 textos-piloto + páginas institucionais (`Sobre`, `Apoie`, `Por onde começar`, `Acessibilidade`).
4. **Semana 3 — Qualidade, SEO & Deploy:**
   - Configurar estrutura i18n (PT-BR ativo, pronto para ES/EN), sitemap, `robots.txt`, JSON-LD e Open Graph.
   - Rodar auditoria `npm run lint`, `astro check`, `axe-core` (WCAG 2.2 AA) e Lighthouse CI.
   - Publicar em produção via **Cloudflare Pages** no domínio `estudemarxismo.com.br`.

---

## 6. Mapa de Documentação (`Docs/`)

Todos os arquivos abaixo estão sincronizados na **versão 2.0** em `C:\Users\pspon\Desktop\20-Areas\Dev\estudemarxismo.com.br\Docs\`:

| Artefato | Arquivo | Papel |
|---|---|---|
| **Tokens Canônicos** | [`Docs/design-tokens.json`](./design-tokens.json) | Fonte única da verdade (3 temas, 6 categorias WCAG AA/AAA, tipografia 19–21px, motion, layout) |
| **Direção de Design & Motion** | [`Docs/DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) | Estética Arquivo Vivo (`mosbyfiles.com`), coreografia de foco, componentes, Tailwind 4 corrigido |
| **Pesquisa de UX** | [`Docs/UX-RESEARCH-REPORT.md`](./UX-RESEARCH-REPORT.md) | Fundamentos de leitura longa, benchmarks, padrões marxistas de estudo e acessibilidade |
| **Pesquisa Técnica & Arquitetura** | [`Docs/RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](./RELATORIO_PESQUISA_ESTUDEMARXISMO.md) | IA, stack Astro + React Islands, Cloudflare Pages, SEO acadêmico, i18n e sustentabilidade |
| **Sumário Estruturado** | [`Docs/report_output.json`](./report_output.json) | Resumo JSON dos achados e stack recomendada |
| **Mockups Aprovados** | [`Docs/mockups/`](./mockups/) | 5 mockups conceituais do sistema visual **Atlas Dialético** (Desktop Claro/Escuro/Sépia, Timeline ISOTYPE e Mobile) |
