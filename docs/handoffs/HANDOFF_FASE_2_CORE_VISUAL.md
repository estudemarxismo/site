# Handoff — Fase 2: Core Visual Atlas Dialético & Leitura Longa

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 2 — Core Visual Atlas Dialético & Leitura` (Milestone `#3` — **CLOSED**)
- **Data de conclusão:** 13/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Handoffs anteriores consultados:**
  - [`docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](HANDOFF_FASE_1_FUNDACAO_TECNICA.md)
  - [`docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md)
- **Issues concluídas:** `#4` (Done), `#5` (Done), `#6` (Done), `#7` (Done), `#8` (Done), `#9` (Done)
- **Commits de referência:** `9f25f0c`, `098dc4b`, `2a5a104`, `956b8e5`, `4f2a6e2`, `44b96f1`, `96e853c`, `af33409`

---

## 1. Inventário de Entregáveis Concluídos

### Issue `#4` — Home, Cabeçalho Global, Rodapé & Acordeão Espacial de 6 Seções

- [`src/components/SiteHeader.astro`](../../src/components/SiteHeader.astro) & [`src/components/SiteFooter.astro`](../../src/components/SiteFooter.astro): logo horizontal (`BrandLogo`), navegação (`Início`, `Trilhas`, `Mapa do Conhecimento`, `Linha do Tempo`, `Sobre`), busca `⌘K` ([`SearchTrigger.tsx`](../../src/components/islands/SearchTrigger.tsx)), seletor de 3 temas ([`ThemeToggle.tsx`](../../src/components/islands/ThemeToggle.tsx)), CTA `Por onde começar?`, menu mobile `<details data-mobile-menu>` com fechamento automático ao tocar fora / `Esc` / troca de rota, e rodapé institucional com créditos MIA (`CC BY-SA 4.0`) e nota de privacidade.
- [`src/components/islands/AtlasAccordionHome.tsx`](../../src/components/islands/AtlasAccordionHome.tsx) & [`src/components/islands/ConceptGraph.tsx`](../../src/components/islands/ConceptGraph.tsx): acordeão espacial de 6 seções color-coded (`01`–`06`), memória da última seção visitada em `localStorage` (`estudemarxismo:last-section`, padrão `01 Materialismo` via [`src/lib/last-section.ts`](../../src/lib/last-section.ts)), fechamento livre (todas fechadas exibem rótulos ampliados), cadeia vertical centralizada com setas `↓` e tom suave da seção no mobile, hover de alto contraste no desktop e faixa de 4 Trilhas em [`src/pages/index.astro`](../../src/pages/index.astro).

### Issue `#5` — Página de Leitura Longa, Régua Cronológica, Minimapa, ABNT & Impressão Limpa

- [`src/layouts/ReadingLayout.astro`](../../src/layouts/ReadingLayout.astro) & [`src/lib/reading.ts`](../../src/lib/reading.ts): prosa protagonista de `680px` em `Source Serif 4` (`19–21px`, leading `1.65`) entregue **100% em HTML estático** (zero `astro-island` dentro de `.reading-prose`), cálculo de progresso sobre `<article>` protegido contra `docHeight <= 0`, gerador de citação **ABNT NBR 6023**, navegação anterior/próximo e bloco automático de procedência/licença (MIA `CC BY-SA 4.0`).
- [`src/components/islands/ChronoRuler.tsx`](../../src/components/islands/ChronoRuler.tsx): régua fixa superior (`1848 · 1867 ● · 1917 · 1945 · 2026`) + barra de progresso de `3px` na cor da seção.
- [`src/components/islands/SectionMinimap.tsx`](../../src/components/islands/SectionMinimap.tsx) & [`src/components/islands/ReadingActions.tsx`](../../src/components/islands/ReadingActions.tsx): minimapa geométrico na borda direita sincronizado via `IntersectionObserver`, Sumário completo abrindo por clique ou tecla **`T`** (fecha com `Esc`), cópia de link direto por seção (`#`), tooltips editoriais `[data-tooltip]` em [`src/styles/global.css`](../../src/styles/global.css), e modo impressão apostila (`@media print` + agrupamento automático `beforeprint`/`afterprint`).
- Página piloto de demonstração (temporária da Fase 2; será convertida em `.mdx` na Issue `#10`): [`src/pages/estudo/o-capital-a-mercadoria.astro`](../../src/pages/estudo/o-capital-a-mercadoria.astro).

### Issue `#6` — Modo Foco, Lanterna de Leitura (`L`), Controle Tipográfico & Ocultação da Barra

- [`src/lib/reading-prefs.ts`](../../src/lib/reading-prefs.ts) & [`src/layouts/BaseLayout.astro`](../../src/layouts/BaseLayout.astro): persistência anti-FOUC (`estudemarxismo:reading-prefs`) de fonte (`19 / 21 / 23px`), espaçamento (`1.65 / 1.85`) e modo de visibilidade da barra (`visible / auto-hide / hidden`).
- [`src/components/islands/FocusModeController.tsx`](../../src/components/islands/FocusModeController.tsx): barra flutuante sincronizada com os 3 temas (`estude:theme-changed`), atalho **`F`** (Modo Foco com recolhimento suave via `opacity + transform`), atalho **`L`** (Lanterna de Leitura com vizinhos em `opacity: 0.45`), ocultação automática ao rolar para baixo ou ocultação permanente com botão discreto de restauração no canto inferior direito.

### Issue `#7` — Glossário Crítico Inline (`?`), Notas Popup (`@floating-ui/react`) & Bottom Sheet

- [`src/data/glossary.ts`](../../src/data/glossary.ts) & [`src/components/Termo.astro`](../../src/components/Termo.astro): marcação editorial simples suportando verbetes reutilizáveis (`<Termo id="...">`) e definições pontuais inline para palavras incomuns (`<Termo definicao="...">`), exibindo o ícone clicável **`?`** ao lado da palavra.
- [`src/components/islands/GlossaryPopover.tsx`](../../src/components/islands/GlossaryPopover.tsx), [`src/components/islands/FootnotePopover.tsx`](../../src/components/islands/FootnotePopover.tsx) & [`src/components/islands/ReadingPopovers.tsx`](../../src/components/islands/ReadingPopovers.tsx): popovers posicionados via `@floating-ui/react` + `motion/react` + `useId()` (zero colisão de IDs com termos repetidos), notas `[1]` em popup com link *"Ir para a nota no rodapé ↓"* e **Bottom Sheet** acessível no mobile (`< 768px`).

### Issue `#8` — Diagramas Didáticos ISOTYPE, VideoCard Privacy-First & Curadoria Externa

- [`src/components/islands/IsotypeDiagram.tsx`](../../src/components/islands/IsotypeDiagram.tsx): 2 diagramas vetoriais interativos inspirados em Otto Neurath (**`D — M — D'`** e **Jornada de Trabalho & Mais-Valia 8h**), controles padronizados (`Anterior / Próximo / Auto / Tela cheia`), clique direto nos elementos/blocos dos gráficos, e síntese completa automática para impressão (`hidden print:block`).
- [`src/components/islands/VideoCard.tsx`](../../src/components/islands/VideoCard.tsx) & [`src/components/islands/MediaLightbox.tsx`](../../src/components/islands/MediaLightbox.tsx): padrão **click-to-load** com thumbnail vetorial ISOTYPE local e **zero `<iframe>` ou requisições ao YouTube/terceiros no carregamento inicial** (`youtube-nocookie.com` carregado apenas após clique).
- [`src/components/ExternalResourcesBlock.astro`](../../src/components/ExternalResourcesBlock.astro): curadoria limpa de podcasts, aulas e links externos (ocultada em `@media print` junto com o vídeo).

### Issue `#9` — Coreografia de View Transitions & Responsividade Multi-Viewport

- [`astro.config.mjs`](../../astro.config.mjs): `devToolbar: { enabled: false }` (impede interferência de cliques na barra inferior durante `npm run dev`).
- View Transitions (`<ClientRouter fallback="swap" />`) com `transition:name` entre card da Home e título da leitura, `transition:persist` + `transition:animate="none"` no cabeçalho e `html.sepia { filter: none !important; }` eliminando qualquer flash entre páginas.
- Barra inferior mobile discreta (`Sumário · Glossário · Tema · Foco · Ocultar`) em `< 768px` com Bottom Sheet de Glossário da página, e matriz responsiva validada em `375px`, `768px`, `1024px` e `1440px`.

### Estado Atual da Suíte de Qualidade e CI (Commit `af33409`)

- **`npm run lint`:** 0 erros, 0 avisos
- **`npx astro check`:** 0 erros, 0 avisos, 0 hints (58 arquivos)
- **`npm test` (Vitest):** **65/65 testes passando** (13 arquivos)
- **`npm run test:e2e` (Playwright + axe-core):** **53/53 testes passando** (8 arquivos, 0 violações `critical`/`serious` nos 3 temas e 4 viewports)
- **GitHub Actions CI (`ubuntu-latest`):** **100% verde** ([run `49145429753`](https://github.com/opedropontes/estudemarxismo/actions/runs/49145429753), `2m08s`, 0 avisos) — `Checkout` SHA-256, `Setup Node 26 LTS`, `npm ci`, `npm audit --audit-level=high`, `npm audit signatures`, `lint`, `astro check`, `vitest`, `build` e `playwright`.

---

## 2. Decisões Editoriais e de Processo Consolidadas na Fase 2

- **Regra de Commit Pós-Validação:** **commits e pushes só são executados após validação e aprovação explícita do autor** (`opedropontes`).
- **Tooltips explicativos:** elementos clicáveis compactos ou simbólicos (`#` de subtítulos, `?`, notas `[1]`/`↩`, controles da barra de leitura, minimapa e diagramas) devem sempre oferecer tooltip claro (`data-tooltip`) no hover/foco desktop.
- **Atalhos de teclado da página de leitura:** **`T`** (Sumário), **`F`** (Modo Foco), **`L`** (Lanterna de Leitura) e **`Esc`** (fecha modais/sumário/foco), sempre ignorando inputs/textareas/editáveis.
- **Chaves oficiais de `localStorage` (para o painel de transparência em `/privacidade/`):**
  - `estudemarxismo:theme` (`papel | dark | sepia`)
  - `estudemarxismo:last-section` (última seção aberta na Home)
  - `estudemarxismo:reading-prefs` (`{ fontSize, lineHeight, toolbarMode }`)

---

## 3. Lições Aprendidas na Fase 2

1. **Colisão de classe `.sepia` no Tailwind CSS v4 (`filter: sepia(100%)` em `<html>`):**
   - **Sintoma:** ao usar o tema Sépia (`<html class="sepia">`), toda troca de página via View Transitions piscava para as cores reais (no Chrome apenas no cabeçalho; no Firefox na página inteira), enquanto o tema Escuro nunca piscava. Além disso, as cores editoriais (carmesim, azul, verde) ficavam amarronzadas.
   - **Causa raiz (confirmada via captura CDP de 20 frames):** o Tailwind CSS v4 possui um utilitário nativo `.sepia { filter: sepia(100%); }`. Ao elevar elementos para a *top layer* durante uma View Transition, o navegador removia momentaneamente o `filter` do `<html>`, revelando as cores sem filtro por `180ms`.
   - **Solução definitiva:** `html.sepia { filter: none !important; }` em [`src/styles/global.css`](../../src/styles/global.css) + teste E2E exigindo `getComputedStyle(document.documentElement).filter === 'none'`.
2. **Astro `<ClientRouter />` injeta `mix-blend-mode: plus-lighter` por padrão:**
   - **Causa raiz:** `plus-lighter` soma os canais RGB da tela antiga e da nova; em temas claros/Sépia (`rgb(251, 245, 230)`), a soma estoura para branco puro (`255, 255, 255`), enquanto no Escuro (`rgb(16, 15, 10)`) passa despercebida.
   - **Solução:** `::view-transition-old(*), ::view-transition-new(*) { mix-blend-mode: normal !important; }`, `transition:animate="none"` no cabeçalho/controles persistentes e `<ClientRouter fallback="swap" />`.
3. **Cascata de camadas no Tailwind CSS v4 (`@layer base` vs `@layer utilities`):**
   - Seletores CSS fora de `@layer` (ex.: `[data-tooltip] { position: relative; }`) têm precedência sobre `@layer utilities` e sobrescrevem `.fixed` do Tailwind. Sempre envolver regras base genéricas em `@layer base`.
4. **Sintaxe de variáveis de cor no Tailwind CSS v4 (`border-[color:var(...)]`):**
   - `border-[var(--minha-cor)]` pode ser interpretado como `border-width` em vez de `border-color`. Usar sempre o prefixo explícito `border-[color:var(--minha-cor)]` e `bg-[color:var(--minha-cor)]`.
5. **Conflito entre `floatingStyles` (`@floating-ui/react`) e animações `y` (`motion/react`):**
   - Animar `y` no mesmo elemento que recebe `style={floatingStyles}` sobrescreve `transform: translate(x, y)` do Floating UI e joga o balão para `(0, 0)`. Sempre separar um `<div>` externo com `ref={refs.setFloating}` + `style={floatingStyles}` e um `<motion.div>` interno para a animação.
6. **`useDismiss` do Floating UI em Bottom Sheets mobile:**
   - Quando o Bottom Sheet mobile não monta `ref={refs.setFloating}`, `useDismiss` interpreta `pointerdown` em links internos do sheet como "clique fora" e fecha o sheet antes do evento `click` disparar (especialmente visível em cliques humanos reais no Firefox). Desativar `outsidePress` quando `isMobile === true` e validar com `mouse.down() → wait → mouse.up()` nos testes E2E.
7. **Pseudo-elementos `[data-tooltip]::after` com `visibility: hidden` expandem `scrollWidth` no Firefox mobile:**
   - Mesmo invisíveis, pseudo-elementos com `width: max-content` próximos à borda direita criam rolagem horizontal no Firefox. Usar `display: none` por padrão (`@media (hover: hover)` no `:hover`) + `overflow-x: clip` em `html, body` (que não quebra `position: sticky`).
8. **Paginação de impressão no Firefox (Bug 132035 / `orphans` e `widows`):**
   - O Firefox ignora `orphans`/`widows` e `break-after: avoid` entre elementos irmãos, deixando subtítulos órfãos no fim da página. Solução universal sem custo editorial no MDX: agrupar dinamicamente `h2`/`h3` + 1º `<p>` dentro de `.print-heading-group { break-inside: avoid; }` no `beforeprint` e restaurar o DOM no `afterprint`.
9. **Astro Dev Toolbar bloqueando cliques no centro inferior em `npm run dev`:**
   - A área invisível de hover do `<astro-dev-toolbar>` (`z-index: 999999`) no centro inferior interceptava cliques na barra flutuante em `375px` e `768px`. Desativar `devToolbar: { enabled: false }` em [`astro.config.mjs`](../../astro.config.mjs) elimina o problema.
10. **GitHub Actions em repositórios Git SHA-256 (`actions/checkout@v4` → `v7.0.1`) e depreciação do Node 20:**
    - **Sintoma:** todas as 16 execuções iniciais do workflow [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) falharam no Step 2 (`Checkout repository`) com `fatal: couldn't find remote ref <hash-64-chars>` (`exit code 128`), fazendo com que todos os testes do CI fossem pulados (`skipped`), além de emitir aviso de depreciação de ações baseadas em `node20`.
    - **Causa raiz:** o repositório utiliza o formato moderno **Git SHA-256** (`extensions.objectformat=sha256`, hashes de 64 caracteres). A versão `actions/checkout@v4` não detecta SHA-256, executa `git init` puro (criando um repositório local SHA-1) e falha ao fazer `fetch` de um commit SHA-256; tanto `checkout@v4` quanto `setup-node@v4` ainda rodavam em `node20`.
    - **Solução definitiva (commit `af33409`):** atualizar os pins por SHA completo em [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) para **`actions/checkout@v7.0.1`** (`3d3c42e5aac5ba805825da76410c181273ba90b1`, que detecta SHA-256 nativamente e executa `git init --object-format=sha256`) e **`actions/setup-node@v7.2.0`** (`8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce`), ambos em `node24` e aderentes aos cooldowns da política (`≥ 90d` major / `≥ 7d` minor-patch).
    - **Prática permanente:** verificar o status do GitHub Actions após cada push na `main` (e manter todas as Actions pinadas em versões `node24+` compatíveis com SHA-256).

---

## 4. Próximos Passos (Entrada da Fase 3 — Ferramentas de Estudo, Busca & Conteúdo Piloto)

> **Atenção:** Aguardar autorização explícita do autor antes de iniciar a Fase 3. Ao iniciar, ler obrigatoriamente este documento.

Sequência planejada do Milestone `#4` (`Fase 3 — Ferramentas de Estudo, Busca & Conteúdo Piloto`):

1. **Issue `#10` (`[Fase 3.1]`):** **Astro Content Collections, Schemas Zod & Grafo de Relacionamentos Auto-Referenciado** (converter a página piloto `.astro` em `.mdx` real em `src/content/textos/pt-br/`, schemas Zod para `textos`, `glossario`, `trilhas`, backlinks automáticos e validação de integridade referencial em testes).
2. **Issue `#11` (`[Fase 3.2]`):** **Busca Global Full-Text com Pagefind (`⌘K`) e Filtros Multi-Eixo** (conectar o botão `Buscar ⌘K` já presente no cabeçalho).
3. **Issue `#12` (`[Fase 3.3]`):** **Linha do Tempo Dialética (`/linha-do-tempo/`)** (marcos teóricos × históricos sincronizados + explorador ISOTYPE).
4. **Issue `#13` (`[Fase 3.4]`):** **Progresso de Estudo Local-First, Anotações Offline (`localStorage`/`IndexedDB`) e Textos Paralelos** (com painel `/privacidade/` de transparência, export/import JSON e limpeza em 1 clique).
5. **Issue `#14` (`[Fase 3.5]`):** **Curadoria e Publicação de 10 Textos Piloto, Trilhas Iniciais e Páginas Institucionais** (`/sobre/`, `/apoie/`, `/privacidade/`, `/estudantes/faq/`).
6. **Issue `#21` (`[Fase 3.6]`):** **Trilhas de Estudo por Perfil (`/trilhas/`) e Visão de Grafo Interativa (`/mapa-do-conhecimento/` + mini-grafo na Home)** com física orgânica *force-directed*, flutuação calma pausando no hover/foco, `prefers-reduced-motion` e **Modo Lista Acessível (A11y)**.
7. **Issue `#23` (`[Fase 3.7]`):** **Player de Áudio/Narração (Web Speech API + MP3 opcional), PWA Offline e Feed RSS/Atom**.
