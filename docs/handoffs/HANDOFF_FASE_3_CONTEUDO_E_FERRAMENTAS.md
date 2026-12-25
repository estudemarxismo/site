# Handoff — Fase 3: Ferramentas de Estudo, Busca & Conteúdo Piloto

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 3 — Ferramentas de Estudo, Busca & Conteúdo Piloto` (Milestone `#4`)
- **Data de conclusão:** 14/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Handoffs anteriores consultados:**
  - [`docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](HANDOFF_FASE_1_FUNDACAO_TECNICA.md)
  - [`docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md)
  - [`docs/handoffs/HANDOFF_FASE_2_CORE_VISUAL.md`](HANDOFF_FASE_2_CORE_VISUAL.md)
- **Issues concluídas na Fase 3:** `#10` (Done), `#11` (Done), `#12` (Done), `#13` (Done), `#14` (Done), `#21` (Done), `#23` (Done)
- **Commits de referência:** `0f0ef5e`, `d7bfc51`, `ba5dafb`, `d207608`, `1fe2e33`, `57958b2`, `a255245`, `4ebe2ce`, `9028b07`

---

## 1. Inventário de Entregáveis Concluídos

### Issue `#10` — Content Collections (Zod), Grafo Semântico, Backlinks, Índices & Botão Voltar ao Topo

- [`src/content.config.ts`](../../src/content.config.ts), [`src/lib/content-schemas.ts`](../../src/lib/content-schemas.ts), [`src/lib/content-graph.ts`](../../src/lib/content-graph.ts) e [`src/lib/content-store.ts`](../../src/lib/content-store.ts): 5 collections validadas em build-time com Zod (`textos`, `trilhas`, `glossario`, `analises`, `timeline`), verificação de procedência MIA/CC BY-SA 4.0, detecção de ciclos em `pre_requisitos`, cálculo automático de **backlinks** e grafo completo (**69 nós** e **412 conexões**).
- Rotas de leitura em [`src/pages/estudo/[...slug].astro`](../../src/pages/estudo/%5B...slug%5D.astro) e [`src/pages/analises/[...slug].astro`](../../src/pages/analises/%5B...slug%5D.astro), além de índices multi-eixo (`/textos/`, `/textos/autores/`, `/textos/temas/`, `/textos/periodos/`, `/analises/`, `/glossario/`, `/trilhas/` e redirecionamentos `/classicos/` e `/cursos/`).
- [`src/components/BackToTop.astro`](../../src/components/BackToTop.astro): botão editorial discreto "Voltar ao topo" sincronizado com barras mobile e oculto na impressão.

### Issue `#11` — Busca Full-Text Local (`Pagefind` + Modal `⌘K`/`Ctrl+K`)

- [`src/components/islands/SearchModal.tsx`](../../src/components/islands/SearchModal.tsx) & [`src/components/islands/SearchTrigger.tsx`](../../src/components/islands/SearchTrigger.tsx): carregamento sob demanda do índice Pagefind (`npm run build` indexa 31 páginas e 2.326 termos em `pt-BR`), fallback JSON em [`src/pages/api/search-fallback.json.ts`](../../src/pages/api/search-fallback.json.ts), filtros por categoria/nível/tipo, destaque `<mark>` de trechos e navegação por teclado (`↑`/`↓` com `scrollIntoView`).

### Issue `#12` — Linha do Tempo Dialética & Síntese Visual ISOTYPE

- [`src/components/islands/DialecticalTimeline.tsx`](../../src/components/islands/DialecticalTimeline.tsx) & [`src/pages/linha-do-tempo/index.astro`](../../src/pages/linha-do-tempo/index.astro): 12 marcos históricos (1845–1961) em duas trilhas sincronizadas (*Marcos Teóricos* × *Marcos Históricos*), drag horizontal suave 1:1 com ponteiro no desktop, filtros pelas 6 categorias, deep-link `#slug` e **Síntese Visual** interativa inspirada em Otto Neurath (variantes *jornada*, *polaridade* e *sequência* clicáveis diretamente no SVG).

### Issue `#13` — Progresso Local-First, Grifos & Anotações Offline, Textos Paralelos & Privacidade

- [`src/lib/study-storage.ts`](../../src/lib/study-storage.ts): persistência local em **IndexedDB** (com fallback automático em `localStorage`/memória), exportação/importação validada em `.json` (mesclar/substituir), exportação de caderno de estudos em `.md` e limpeza completa em 1 clique.
- [`src/components/islands/AnnotationLayer.tsx`](../../src/components/islands/AnnotationLayer.tsx), [`src/components/islands/StudyProgressTracker.tsx`](../../src/components/islands/StudyProgressTracker.tsx) & [`src/components/islands/ContinueStudyingBanner.tsx`](../../src/components/islands/ContinueStudyingBanner.tsx): seleção de trecho com popover de 4 cores (`ouro`, `carmesim`, `azul`, `verde`) + notas pessoais, barra lateral de anotações (atalho `N`), marcação de conclusão e faixa *"Continuar de onde parou"* na Home.
- [`src/components/islands/ParallelTextToggle.tsx`](../../src/components/islands/ParallelTextToggle.tsx) & [`src/components/PassagemParalela.astro`](../../src/components/PassagemParalela.astro): alternância única **`Exibir Original` / `Ocultar Original`** (lado a lado no desktop, intercalado no mobile).
- [`src/components/islands/LocalDataPanel.tsx`](../../src/components/islands/LocalDataPanel.tsx) & [`src/pages/privacidade/index.astro`](../../src/pages/privacidade/index.astro): página **Privacidade & Meu Progresso** sem jargões técnicos e sincronizada ao seletor de tema do sistema.

### Issue `#14` — Acervo Piloto Completo, Trilhas com Quiz, Glossário & Páginas Institucionais

- **Acervo piloto publicado (69 itens interligados):**
  - **10 textos clássicos** (`src/content/textos/pt-br/`): *Manuscritos Econômico-Filosóficos (1844)*, *Teses sobre Feuerbach (1845)*, *A Ideologia Alemã (1846)*, *Manifesto do Partido Comunista (1848)*, *Salário, Preço e Lucro (1865)*, *O Capital — Cap. I: A Mercadoria (1867)*, *A Guerra Civil na França (1871)*, *Reforma ou Revolução? (1899)*, *Imperialismo, Fase Superior do Capitalismo (1916)* e *O Estado e a Revolução (1917)*.
  - **13 análises, guias, perfis biográficos e dossiês** (`src/content/analises/pt-br/`): 3 guias de leitura (*O Capital*, *Cadernos do Cárcere*, *Os Condenados da Terra*), 7 perfis biográficos (*Marx*, *Engels*, *Luxemburgo*, *Lênin*, *Gramsci*, *Caio Prado Jr.*, *Clóvis Moura*) e 3 dossiês contemporâneos (*Plataformas & IA*, *Crise Climática & Metabolismo*, *Brasil: Dependência & Desigualdade*).
  - **25 verbetes críticos no Glossário** (`src/content/glossario/pt-br/`), **4 Trilhas de Estudo** (`src/content/trilhas/pt-br/`) com reflexão e mini-quiz por etapa, e **12 marcos históricos** (`src/content/timeline/pt-br/`).
- **Páginas institucionais e navegação consolidada:** `/sobre/`, `/apoie/`, `/estudantes/`, `/estudantes/faq/` (e `/faq/`), `/acessibilidade/`, `/manutencao/`, além do menu unificado **Conteúdos** (`Acervo`, `Clássicos`, `Guias e Dossiês`, `Trilhas`, `Glossário`).

### Issue `#21` & Refinamentos da Home — Trilhas Interativas, Diagnóstico, Grafo Local, Mapa 3D & Mini-Grafo Dinâmico

- [`src/lib/study-tracks.ts`](../../src/lib/study-tracks.ts), [`src/components/islands/OnboardingQuiz.tsx`](../../src/components/islands/OnboardingQuiz.tsx), [`src/components/islands/TrackStepQuiz.tsx`](../../src/components/islands/TrackStepQuiz.tsx) & [`src/pages/trilhas/[slug]/index.astro`](../../src/pages/trilhas/%5Bslug%5D/index.astro): diagnóstico *"Por onde começar?"* em 3 perguntas, rotas dedicadas por trilha com mini-quizzes persistentes e [`src/components/islands/ReadingContextBridge.tsx`](../../src/components/islands/ReadingContextBridge.tsx) adaptando o próximo passo da leitura à trilha ativa.
- [`src/lib/graph-layout.ts`](../../src/lib/graph-layout.ts), [`src/components/islands/GlobalKnowledgeGraph.tsx`](../../src/components/islands/GlobalKnowledgeGraph.tsx) & [`src/components/islands/LocalKnowledgeGraph.tsx`](../../src/components/islands/LocalKnowledgeGraph.tsx):
  - **Mapa do Conhecimento (`/mapa-do-conhecimento/`):** renderizador imperativo **Canvas 2D a 60fps** em **globo 3D** com rotação livre por quaternions (`360°` + inércia), mini-globos internos por categoria, raio proporcional às referências recebidas, zoom via scroll (normalizado entre Chrome/Firefox), expansão apenas do palco em tela inteira, Play/Pause, busca, painel recolhível de filtros (`Categorias` + `Tipo | Progresso`), **Modo Lista Acessível** e botão *"Conceito aleatório"*.
  - **Grafo Local** nas páginas de leitura e **Mini-Grafo Dinâmico por Categoria na Home** ([`ConceptGraph.tsx`](../../src/components/islands/ConceptGraph.tsx) + [`AtlasAccordionHome.tsx`](../../src/components/islands/AtlasAccordionHome.tsx)) consumindo diretamente os nós reais de cada seção sobre grade cartográfica técnica sutil (`24×24`), com destaque em carmesim (`::selection` também tematizado em carmesim).

### Issue `#23` — Player de Áudio/Voz, PWA Offline & Feed RSS/Atom

- [`src/lib/audio-reader.ts`](../../src/lib/audio-reader.ts) & [`src/components/islands/AudioReaderPlayer.tsx`](../../src/components/islands/AudioReaderPlayer.tsx): leitura em voz alta **100% local via Web Speech API** (PT-BR, seleção e persistência de voz via `voiceschanged`, velocidade `0.8x–2x`, navegação por parágrafo, limpeza de `[1]`/`?`/`#` e originais, destaque do parágrafo ativo, fallback gracioso) e suporte opcional no frontmatter a narrações gravadas (`audio_url` `.mp3`/`.opus`, `audio_narrador`, `audio_duracao`).
- [`public/manifest.webmanifest`](../../public/manifest.webmanifest), `public/icons/`, [`public/sw.js`](../../public/sw.js), [`src/pages/offline.astro`](../../src/pages/offline.astro) & [`src/components/islands/InstallPwaButton.tsx`](../../src/components/islands/InstallPwaButton.tsx): PWA instalável com ícones `maskable`, estratégia *cache-first* para assets/fontes + *stale-while-revalidate* para rotas HTML visitadas (incluindo transições via `<ClientRouter />`) e página editorial `/offline/`.
- [`src/lib/rss.ts`](../../src/lib/rss.ts) & [`src/pages/rss.xml.ts`](../../src/pages/rss.xml.ts): Feed RSS 2.0 com `atom:link rel="self"` listando textos, análises e trilhas sem coleta de e-mail/cadastro.

### Estado Atual da Suíte de Qualidade (Commit `9028b07`)

- **`npm run lint`:** 0 erros, 0 avisos (ESLint 10 + Astro + jsx-a11y)
- **`npx astro check`:** 0 erros, 0 avisos, 0 hints (141 arquivos)
- **`npm test` (Vitest):** **22/22 arquivos · 115/115 testes passando**
- **`npm run build`:** **50 páginas estáticas + `/rss.xml` + índice Pagefind** gerados sem erros
- **`npx playwright test --workers=6` (Playwright + axe-core):** **98/98 testes E2E passando** nos temas Papel, Arquivo e Sépia e nos viewports `375px`, `768px`, `1024px` e `1440px` (0 violações críticas/sérias).

---

## 2. Decisões Editoriais, de Processo e Backlog Criadas na Fase 3

- **Regra permanente de encerramento de fase:** atualizar [`README.md`](../../README.md) ao final de **toda** fase junto com o respectivo handoff.
- **Vocabulário público PT-BR:** usar `Início`, `Conteúdos`, `acervo`, `seção`, `Síntese Visual` (na Linha do Tempo), `Exibir Original` / `Ocultar Original` e `Meu Progresso` (evitar termos internos como *prancha*, *Atlas*, *paralelo* ou jargões como *IndexedDB* na interface pública).
- **Novas chaves locais (`localStorage`) registradas:**
  - `estudemarxismo:last-read`, `estudemarxismo:study-fallback`, `estudemarxismo:parallel-mode`
  - `estudemarxismo:quiz-answers`, `estudemarxismo:active-track`
  - `estudemarxismo:audio-rate`, `estudemarxismo:audio-voice`
- **Issues futuras abertas no Backlog:**
  - `#28` — Atalho `destacar_na_timeline` para interligar textos/verbetes diretamente ao marco na Linha do Tempo.
  - `#29` — Documentação técnica completa da arquitetura e do código-fonte.

---

## 3. Lições Aprendidas na Fase 3

1. **Performance e estabilidade no Firefox: SVG 60fps vs. Canvas 2D imperativo:**
   - **Sintoma:** reordenar `69` elementos `<g>` e re-rasterizar `<text>` SVG com `paint-order: stroke` + CSS custom properties a 60fps via `setState` no React causou crash da aba no Firefox (*"Ops, esta aba falhou"*).
   - **Solução definitiva:** usar **HTML5 `<canvas>` 2D imperativo** dirigido apenas por `refs` em `requestAnimationFrame` para grafos animados a 60fps (`dpr <= 2`, paleta e grade cacheadas em `CanvasPattern` via `MutationObserver`), mantendo o DOM estático (SVG ou tabela) apenas para elementos imóveis e leitores de tela (`sr-only` + Modo Lista Acessível).
2. **Normalização de scroll do mouse (`wheel`) entre Chrome e Firefox:**
   - O Firefox envia `deltaMode === 1` (`DOM_DELTA_LINE`, ex.: `±3`) enquanto o Chromium envia `deltaMode === 0` (`DOM_DELTA_PIXEL`, ex.: `±120`). Sempre usar listener nativo `{ passive: false }` e normalizar `deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * 120 : deltaY`.
3. **Conformidade WCAG 2.5.3 (`label-content-name-mismatch`) em SVGs interativos:**
   - O `axe-core` inspeciona textos visuais truncados (`…`) dentro de elementos com `role="button"` ou `<a>` com `aria-label`, mesmo com `aria-hidden="true"`. Sempre separar rótulos `<text>` em uma camada irmã `<g aria-hidden="true">` fora do elemento interativo, e usar `<path>` vetorial em vez de caracteres Unicode como `<text>✓</text>`.
4. **Contraste WCAG 2.2 e transições de tema no `ThemeToggle`:**
   - Evitar `opacity-75` sobre texto em `--color-accent` (`#c41e3a`), evitar `text-[var(--color-success)]` sobre `--color-bg-subtle` (`#f2ebe0`, razão `4.23:1 < 4.5:1`) e não aplicar `transition-colors` no `ThemeToggle` persistido durante o primeiro frame de carga/limpeza para não gerar falsos negativos intermediários de contraste no `axe-core`.
   - Ao limpar todos os dados locais, recalcular o tema efetivo via `resolveSystemDefaultTheme()` e disparar `estude:theme-changed` (também no `applySavedPreferences` das View Transitions) para que o `ThemeToggle` com `transition:persist` nunca fique dessincronizado.
5. **Service Worker (`public/sw.js`) com Astro `<ClientRouter />` e Firefox DevTools:**
   - Transições internas do `<ClientRouter />` buscam páginas via `fetch()` (`request.mode !== 'navigate'`). Um SW que trate `/offline/` apenas para `request.mode === 'navigate'` devolve erro em texto puro ao clicar em links internos offline; é preciso tratar rotas sem extensão e `text/html` de forma uniforme e usar `Promise.allSettled` no pré-cache de instalação.
   - No Firefox DevTools, o seletor *Rede → Offline* não intercepta requisições internas do Service Worker; para validar o modo offline real no Firefox, usar **Arquivo → Modo offline** ou interromper o servidor local.
6. **Cache de schema em `astro dev`:**
   - Alterações no `src/content.config.ts` ou nos schemas Zod exigem reiniciar o processo `astro dev` (ou limpar `.astro/`) para o compilador MDX enxergar novos campos de frontmatter sem falsos avisos.

---

## 4. Próximos Passos (Entrada da Fase 4 — Acessibilidade, SEO, i18n & Lançamento)

> **Atenção:** Aguardar autorização explícita do autor antes de iniciar a Fase 4 (`Milestone #5`).

- **Issues planejadas no Milestone `#5`:** `#15`, `#16` e `#17`.
- Ao iniciar qualquer issue, inspecionar via `gh issue view`, sincronizar status nativo e Kanban (`in_progress` → `in_review` → `done:close`), consultar o **Modern Web Guidance** para tarefas de HTML/CSS/JS cliente e acompanhar o CI no GitHub Actions após cada push.
