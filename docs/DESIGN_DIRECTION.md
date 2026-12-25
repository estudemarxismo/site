# Design Direction — estudemarxismo.com.br ("Atlas Dialético")

**Versão:** 2.3 (Atlas Dialético — Política Estável/LTS · revisão de identidade 17/12/2026: Cinza-Papel + Archivo 900) | **Data:** Dezembro 2026 | **Status:** Oficializado para Fase 1 (Implementação)  
**Stack:** Astro 7.4.x + Tailwind CSS 4.3.x (CSS-first) + React 19.3 Islands (`@astrojs/react`) + Motion 14 (`motion/react`) + TypeScript 6.0 + Node 26 LTS + Astro View Transitions  
**Identidade Visual Autoral:** **Atlas Dialético** *(Cartografia de Ideias, Grid Editorial Suíço e linguagem visual ISOTYPE inspirada em Otto Neurath — com o rigor de acabamento e ritmo de motion inspirados em [mosbyfiles.com](https://www.mosbyfiles.com/), sem copiar a metáfora de pastas/fichário)*  
**Fonte Canônica de Tokens:** [`design-tokens.json`](./design-tokens.json) | **Mockups Aprovados:** [`docs/mockups/`](./mockups/)

---

## 1. Conceito Visual & Princípios (North Star)

> **Identidade: "Atlas Dialético"** — Uma raiz histórica autêntica ligada ao próprio pensamento marxista: **ISOTYPE**, a linguagem visual de diagramas criada nos anos 1920 por **Otto Neurath** (economista marxista e pioneiro do design de informação), combinada com o rigor do **grid editorial suíço** e o prazer tátil de uma plataforma de estudo contemporânea.

| Princípio | Aplicação Concreta |
|---|---|
| **Texto como protagonista absoluto** | `Source Serif 4 Variable` em **19–21px**, leading `1.65`, medida `680px` (~68–72 chars/linha), 3 temas de conforto (Papel, Arquivo Escuro, Sépia). |
| **Cartografia Espacial (Acordeão + Grafo)** | Home e Biblioteca como **6 pranchas verticais em acordeão suíço** (barras horizontais empilhadas no mobile) que se expandem revelando um **grafo interativo de conceitos** e obras por nível. |
| **Didática Visual ISOTYPE** | Conceitos complexos (*D — M — D'*, *Jornada de Trabalho & Mais-Valia*, *Luta de Classes*) ganham **diagramas geométricos animados passo a passo** integrados ao fluxo de leitura e à Linha do Tempo Dialética. |
| **Motion a serviço do foco (nunca distração)** | Transições geométricas calmas (`cubic-bezier(0.22, 1, 0.36, 1)`), **Modo Foco ("Lanterna de Leitura")** que suaviza parágrafos vizinhos, minimapa lateral de traços puros e popovers de glossário/notas sem tirar os olhos da linha; respeito estrito a `prefers-reduced-motion`. |
| **Acessibilidade nativa e verificada (WCAG 2.2 AA/AAA)** | Todos os pares de cor validados matematicamente pela fórmula W3C (texto principal >= 14:1 AAA nos 3 temas; links, botões e pranchas >= 4.5:1 AA). |
| **Performance como feature** | Texto 100% HTML estático via Astro; React + Motion hidratados apenas nas ilhas interativas; fontes OFL self-hosted (`woff2`); imagens otimizadas no build via `Astro Assets`. |

---

## 2. Sistema de Cores & Temas (Validado Matematicamente — WCAG 2.2)

> **Regra de Arquitetura CSS (Tailwind 4):** Os 3 temas são controlados por classe no `<html>` (`default` = Claro/Papel, `.dark` = Arquivo Escuro, `.sepia` = Sépia) via `@custom-variant`. **Nunca** inverta escalas numéricas base dentro de `.dark`; altere apenas tokens semânticos (`--color-bg`, `--color-ink`, `--color-accent`, etc.) para evitar o bug de dupla inversão.

> **Verificação automatizada dos contrastes (issue #41):** as razões `X.XX:1 (AA/AAA)` das tabelas abaixo e do `design-tokens.json` são strings **manuais** e podem mentir. O teste `tests/unit/design-tokens-contrast.test.ts` **recomputa** cada razão a partir dos valores de cor reais do `src/styles/global.css` (variáveis por tema), usando a fórmula oficial WCAG 2.x (luminância relativa sRGB) e exigindo coincidência em ±0.1; também garante os pisos AA (≥4.5 texto normal, ≥3.0 texto grande/UI). Ao mudar qualquer cor, o teste falha com o token, a razão documentada e a recomputada. Sem dependência nova (conversão hex/rgb/hsl/oklch→sRGB implementada no próprio teste).

### 2.1 Os 3 Temas de Leitura

> **Padrão do produto = Papel (decisão do dono, 17/12/2026, verbatim: "o tema visual padrão deve ser o Papel e não o Arquivo").** Sem preferência salva em `localStorage` (`estudemarxismo:theme`), o site abre **sempre** em **Papel** — `prefers-color-scheme` **não** é consultado na resolução inicial (antes, um SO escuro abria o site em "Arquivo Escuro"). `Arquivo` (`.dark`) e `Sépia` (`.sepia`) valem **apenas por escolha explícita** do leitor, que persiste. Regra implementada em `src/lib/theme.ts#resolveInitialTheme` e duplicada — por ser script inline, sem imports — no script anti-FOUC de `src/layouts/BaseLayout.astro`; o contrato é coberto por `tests/unit/theme.test.ts` e `tests/unit/theme-default-papel.test.ts`. Os `<meta name="theme-color">` com `media="(prefers-color-scheme: …)"` em `BaseLayout.astro` **permanecem**: são apenas a cor da barra do navegador, não o tema do site.

#### Tema 1: Papel (Claro — Padrão na Folha de Leitura · Zero Branco Puro · **Cinza-Papel**)
>
> **Revisão de identidade de 17/12/2026 (decisão do dono, verbatim: fundo = "Opção 3 cinza-papel"; títulos = "Opção B" Archivo 900).** Saímos do creme saturado `#faf6ef` (que puxava a página para o "papel envelhecido" e ficava próximo do Sépia) para um neutro levemente quente **`#f2f2f0`**, que deixa o carmesim `#9e1526` ser o único acento cromático da página. Os temas **Arquivo (`.dark`) e Sépia (`.sepia`) não mudaram de fundo** — apenas herdam a nova fonte de título (Archivo).
>
> `--color-ink-muted` foi escolhido para **manter AA (≥4,5:1) nas três superfícies** do tema: **`#67665f`** = 5.14:1 vs `bg`, 4.74:1 vs `bg-subtle`, 5.52:1 vs `bg-elevated`. `--color-border-strong` é **derivado** de `--color-border` (um degrau mais escuro: `#a9a9a2`, 2.11:1 vs `bg`).

| Token Semântico | Hex | Uso | Contraste vs `--color-bg` |
|---|---|---|---|
| `--color-bg` | `#f2f2f0` | Folha de leitura (Cinza-Papel neutro, sem branco puro) | — |
| `--color-bg-elevated` | `#fafafa` | Cards, popovers, gavetas | — |
| `--color-bg-subtle` | `#e9e9e5` | Callouts, abas inativas, áreas de apoio | — |
| `--color-desk-bg` | `#100f0a` | Mesa arquivística escura (Home / Biblioteca) | — |
| `--color-ink` | `#191918` | Texto corrido e títulos | **15.70:1 (AAA)** |
| `--color-ink-secondary` | `#585751` | Leads, subtítulos, resumos | **6.47:1 (AA)** |
| `--color-ink-muted` | `#67665f` | Metadados, legendas, notas de rodapé | **5.14:1 (AA)** / elev: **5.52:1 (AA)** / subtle: **4.74:1 (AA)** |
| `--color-border` | `#c8c8c2` | Hairlines (1px), regra de fichário | — |
| `--color-border-strong` | `#a9a9a2` | Bordas em hover, inputs (derivado) | — |
| `--color-accent` | `#9e1526` | **Carmesim Editorial** (links, CTAs, foco) | **7.24:1 (AAA)** / marfim `#faf6ef`: **7.53:1 (AAA)** |
| `--color-accent-hover` | `#7a0f1c` | Hover de links e botões primários | **9.80:1 (AAA)** / marfim `#faf6ef`: **10.19:1 (AAA)** |

#### Tema 2: Arquivo (Escuro — `.dark`)

| Token Semântico | Hex | Uso | Contraste vs `--color-bg` |
|---|---|---|---|
| `--color-bg` | `#100f0a` | Superfície principal carvão arquivístico | — |
| `--color-bg-elevated` | `#1a1915` | Cards, popovers, gavetas | — |
| `--color-bg-subtle` | `#25231e` | Callouts, inputs, blocos de código | — |
| `--color-ink` | `#f5f0eb` | Texto principal quente (zero ofuscamento) | **16.94:1 (AAA)** |
| `--color-ink-secondary` | `#d6d0c8` | Leads e subtítulos | **12.53:1 (AAA)** |
| `--color-ink-muted` | `#a8a29a` | Metadados e notas | **7.58:1 (AAA)** / elev: **6.95:1 (AA)** |
| `--color-border` | `#2f2c26` | Divisores finos | — |
| `--color-accent` | `#e85d75` | Vermelho editorial luminoso | **5.71:1 (AA)** / elev: **5.24:1 (AA)** |
| `--color-accent-hover` | `#f27b90` | Hover de links e botões | **7.32:1 (AAA)** |
| `--color-accent-ink` | `#100f0a` | Texto sobre botão primário no modo escuro | **5.71:1 (AA)** |

#### Tema 3: Sépia (Leitura Prolongada Quente — `.sepia`)

| Token Semântico | Hex | Uso | Contraste vs `--color-bg` |
|---|---|---|---|
| `--color-bg` | `#fbf5e6` | Papel envelhecido quente | — |
| `--color-bg-elevated` | `#f4ebd6` | Popovers e gavetas | — |
| `--color-bg-subtle` | `#ede1c6` | Callouts e áreas secundárias | — |
| `--color-ink` | `#2c241b` | Tinta marrom-grafite | **14.04:1 (AAA)** |
| `--color-ink-secondary` | `#4a3f33` | Leads e subtítulos | **9.42:1 (AAA)** |
| `--color-ink-muted` | `#635647` | Metadados e notas | **6.54:1 (AA)** |
| `--color-border` | `#dfd3ba` | Divisores finos | — |
| `--color-accent` | `#a81831` | Vermelho profundo sobre sépia | **6.80:1 (AA)** / marfim `#faf6ef`: **6.86:1 (AA)** |

### 2.2 Cores Semânticas (Validadas AA/AAA)

| Estado | Claro (`#f2f2f0`) | Escuro (`#100f0a`) | Sépia (`#fbf5e6`) |
|---|---|---|---|
| `success` | `#15803d` (4.47:1 — AA em texto grande) | `#4ade80` (11.01:1 AAA) | `#166534` |
| `warning` | `#a16207` (4.39:1 — AA em texto grande) | `#facc15` (12.53:1 AAA) | `#854d0e` |
| `error` | `#b91c1c` (5.77:1 AA) | `#f87171` (6.93:1 AA) | `#991b1b` |
| `info` | `#1d4ed8` (5.98:1 AA) | `#60a5fa` (7.54:1 AAA) | `#1e40af` |

### 2.3 Sistema de 6 Categorias Color-Coded (Pastas Estilo `mosbyfiles.com`)

Cada corrente teórica possui uma cor arquivística usada na **pasta 3D da Home/Biblioteca**, nos **furos da margem do fichário**, nas **abas laterais** e na **barra de progresso** daquele estudo:

| Categoria | Cor da Pasta | Texto na Pasta (Contraste) | Texto no Claro | Texto no Escuro | Texto no Sépia |
|---|---|---|---|---|---|
| **Materialismo Histórico** | `#b91c2e` | `#faf6ef` (**5.96:1 AA**) | `#b91c2e` (5.73:1) | `#f27b90` (7.32:1) | `#a81831` (6.80:1) |
| **Economia Política** | `#1e40af` | `#faf6ef` (**8.10:1 AAA**) | `#1e40af` (7.78:1) | `#60a5fa` (7.54:1) | `#1e40af` (8.02:1) |
| **Filosofia & Dialética** | `#eab308` | `#100f0a` (**10.00:1 AAA**) | `#925408` (5.36:1) | `#facc15` (12.53:1) | `#854d0e` (6.30:1) |
| **História & Movimentos** | `#0c6b58` | `#faf6ef` (**5.98:1 AA**) | `#0c6b58` (5.75:1) | `#34d399` (9.98:1) | `#0c6b58` (5.92:1) |
| **Teoria Crítica** | `#581e70` | `#faf6ef` (**10.63:1 AAA**) | `#581e70` (10.21:1) | `#c084fc` (7.26:1) | `#581e70` (10.52:1) |
| **Questão Nacional & Colonial** | `#b53a14` | `#faf6ef` (**5.44:1 AA**) | `#b53a14` (5.23:1) | `#fb923c` (8.48:1) | `#9a3412` (6.72:1) |

---

## 3. Tipografia (Sistema de 4 Vozes — Leitura Longa 19–21px)

> **Por que saímos da Fraunces (17/12/2026 — "Opção B" do relatório `propostas-titulos-bold.md`):** (1) o par *Fraunces + Source Serif 4* era serif com serif — lia como "template editorial" e não criava contraste entre título e corpo; (2) uma grotesca black dá **presença imediata** ao H1 e devolve função ao carmesim (só kicker, link e uma palavra), em vez de cor decorativa; (3) a Archivo é variável (eixo `wdth`), então o mesmo arquivo entrega 400–900 **e** a largura 92% do H1. O subset `latin` cobre todo o pt-BR (`ã õ ç á é í ú â ê ô à`) — os arquivos da Fraunces (`latin` + `latin-ext`, ~127 KB) foram **removidos** por ficarem órfãos, junto do `@font-face` e do `preload`.

Inspirado no forte contraste de vozes do `mosbyfiles.com`, todas as fontes são **OFL, self-hosted em `woff2`** (excelente cobertura de acentuação PT-BR):

| Papel | Família | Eixos / Pesos | Uso |
|---|---|---|---|
| **Display** | **Archivo Variable** | `wght` 400–900, `wdth` 62–125% | `h1` (900, largura 92%), `h2`/`h3` (800), kickers e títulos de seção |
| **Leitura (Protagonista)** | **Source Serif 4 Variable** | `wght` 200–900, `opsz` | Todo texto corrido (`p`, `li`, `blockquote`), resumos e o **negrito inline** |
| **UI & Pastas** | **IBM Plex Sans** | 400, 500, 600, 700 | Navegação, abas de pastas, botões, etiquetas |
| **Arquivística / Meta** | **IBM Plex Mono** | 400, 500, 600 | Autor, ano, edição, referências, legendas de mídia, progresso, código |

### Hierarquia de Títulos (relatório `propostas-titulos-bold.md` · decisão do dono 17/12/2026)

| Elemento | Tamanho | Entrelinha | Peso | Tracking | Cor |
|---|---|---|---|---|---|
| kicker / eyebrow | 11px | 1 | 700 | `.18em` | `--color-accent` |
| H1 | `clamp(32px, 5vw, 50px)` | 1.04 | **900** (largura 92%) | `−.022em` | `--color-ink` |
| lead | 19px | 1.58 | 400 | 0 | `--color-ink-secondary` |
| H2 (página) | `clamp(21px, 3vw, 29px)` | 1.14 | **800** | `−.012em` | `--color-ink` |
| H3 (página) | 19px | 1.25 | 800 | `−.006em` | `--color-ink` |
| corpo | 17px | 1.68 | 400 | 0 | `--color-ink` |
| destaque inline (`strong`) | — | — | **700 do CORPO** (Source Serif 4) | 0 | `--color-ink` |
| link (prosa) | — | — | 700 | 0 | `--color-accent` → hover `--color-accent-hover` |

- **Regra de cor:** peso e cor competem pelo mesmo olho. H1/H2 ficam em **tinta**; o carmesim marca o **kicker**, o **link** e **uma palavra** do H2 — nunca o título inteiro.
- **Razão H1 : corpo ≈ 3,0×** (50 : 17). Abaixo de ~2,5× o H1 deixa de ser imponente; acima de ~3,5× parece de outra página.
- **Leitura longa tem escala própria:** na prosa (`.reading-prose`) o H2/H3 mantêm a escala editorial de long-form (`clamp(30–40px)` / `clamp(24–30px)`) em vez do H2 de página de 21–29px — com corpo de 19–21px, um H2 de 21–29px achataria a hierarquia de quem lê 30min+.
- **Escapes explícitos:** títulos com a classe `font-mono` (rótulos de UI: rodapé, "Conceitos-chave deste texto", cabeçalho da busca) e títulos dentro de `<dialog>` (Anotações, confirmações) **não** recebem a hierarquia editorial — são UI e mantêm a escala utilitária.
- **Primitivo `.kicker`:** definido em `src/styles/global.css` (11px · 700 · `.18em` · uppercase · carmesim). Os ~91 rótulos "eyebrow" existentes ainda usam `font-mono` inline; migrá-los é decisão pendente do dono (troca mecânica, mas toca ~20 arquivos).

### Escala Fluida & Regras de Leitura Longa

- **Corpo de leitura (`--text-body-reading`):** `clamp(1.1875rem, 1.14rem + 0.24vw, 1.3125rem)` (**19px mobile → 21px desktop**) com `line-height: 1.65` e `max-width: 42.5rem` (`680px`, ~68–72 caracteres/linha).
- **Ritmo vertical:** espaço entre parágrafos de `1.35em`; `hyphens: auto`; `text-wrap: pretty`; algarismos antigos (`onum`) no texto corrido e algarismos tabulares (`tnum`) em datas/progresso.
- **Controle do leitor:** no painel de leitura (ou Modo Foco), o usuário pode ajustar tamanho da fonte (`P / M / G`: 19px / 21px / 23px) e espaçamento (`1.55 / 1.65 / 1.8`), persistido em `localStorage`.

---

## 4. Arquitetura Visual & Layouts ("Atlas Dialético")

Referências visuais aprovadas em [`docs/mockups/`](./mockups/):

- Conceito geral: [`01-atlas-dialetico-conceito.jpg`](./mockups/01-atlas-dialetico-conceito.jpg)
- Home Modo Escuro + Grafo: [`02-home-modo-escuro-grafo.jpg`](./mockups/02-home-modo-escuro-grafo.jpg)
- Leitura Longa Sépia + Foco + Glossário: [`03-leitura-sepia-foco-glossario.jpg`](./mockups/03-leitura-sepia-foco-glossario.jpg)
- Linha do Tempo & Explorador ISOTYPE: [`04-linha-do-tempo-isotype.jpg`](./mockups/04-linha-do-tempo-isotype.jpg)
- Mobile Responsivo (3 telas): [`05-mobile-responsivo.jpg`](./mockups/05-mobile-responsivo.jpg)

### 4.1 Home & Biblioteca: Acordeão Espacial Suíço + Grafo Conceitual (`AtlasAccordionHome.tsx`)

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ estudemarxismo.com.br  1848 — 2026   Textos · Trilhas · Glossário  [⌘K] │
├────┬───────────────────────────────────────────────────┬────┬────┬────┬─┤
│ 01 │  02 // ECONOMIA POLÍTICA      ATLAS DIALÉTICO 02  │ 03 │ 04 │ 05 │0│
│ // │  ┌─────────────────────────────────────────────┐  │ // │ // │ // │6│
│ MA │  │  [Mercadoria] ──▶ [Trabalho Abstrato]       │  │ DI │ HI │ TE │ │
│ TE │  │       │                    │                │  │ AL │ ST │ OR │C│
│ RI │  │       ▼                    ▼                │  │ ÉT │ ÓR │ IA │O│
│ AL │  │  [Mais-Valia] ◀─────── [Crise]              │  │ IC │ IA │    │L│
│ IS │  └─────────────────────────────────────────────┘  │ A  │    │ CR │O│
│ MO │  ┌──────────────────────┐ ┌─────────────────────┐ │    │    │ ÍT │N│
│    │  │ O Capital, Livro I   │ │ Salário, Preço...   │ │    │    │ IC │I│
│    │  │ 1867 · Intermediário │ │ 1865 · Iniciante    │ │    │    │ A  │A│
│    │  └──────────────────────┘ └─────────────────────┘ │    │    │    │L│
└────┴───────────────────────────────────────────────────┴────┴────┴────┴─┘
```

- **Desktop (`>= 1024px`):** 6 pranchas verticais em acordeão fluido sobre grid suíço de `1px`. Clicar/selecionar uma prancha expande-a (~55% da largura) revelando o **grafo interativo de conceitos** + cards de entrada rápida por nível.
- **Mobile (`< 1024px`):** converte-se em **6 barras horizontais empilhadas** (`>= 44px` de altura para toque) que se abrem verticalmente com cards limpos, sem overflow horizontal.
- **Teclado & Acessibilidade:** todas as pranchas são `<button aria-expanded>` navegáveis por `Tab`/setas; os nós do grafo são focáveis e navegáveis por teclado.

### 4.2 Página de Estudo: Prancha de Leitura Limpa (`ReadingLayout.astro`)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ ████████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ (progresso 3px)   │
│ ATLAS DIALÉTICO / CAPÍTULO I     1848 · 1867 ● · 1917 · 1945 · 2026      │
├──────────────────────────────────────────────────────────────┬───────────┤
│                                                              │           │
│   ECONOMIA POLÍTICA · 1867                                   │ ┌───────┐ │
│   O Capital — A Dupla Natureza do Trabalho                   │ │Gloss. │ │ ← Popover
│                                                              │ │Crítico│ │   sob
│   [Parágrafos anteriores suavizados no Modo Foco...]         │ └───────┘ │   demanda
│                                                              │           │   +
│   Texto protagonista em Source Serif 4 (21px, leading 1.65,  │ ┌───────┐ │   Card de
│   max-width 680px) com termo [trabalho abstrato] sublinhado  │ │▶ Vídeo│ │   Videoaula
│   e [Diagrama ISOTYPE D — M — D'] animado passo a passo.     │ │ 14min │ │   ISOTYPE
│                                                              │ └───────┘ │
│                                                              │   │       │ ← Minimapa
│                                                              │   ● (h2)  │   de traços
│                                                              │   │       │   puros
│                             ┌──────────────────────────────┐ │           │
│                             │ Papel Escuro [Sépia] A- A+ F │ │           │ ← Barra
└─────────────────────────────┴──────────────────────────────┴─┴───────────┘   discreta
```

- **Régua Cronológica Superior:** barra ultrafina (`40px`) situando a obra na história (`1848 — 2026`) com linha de progresso de `3px` na cor da categoria.
- **Coluna de Leitura Pura:** `max-width: 680px` (`42.5rem`), `19–21px`, sem 3 colunas fixas competindo com o texto.
- **Minimapa Geométrico (`SectionMinimap.tsx`):** traços finos na borda direita marcando as seções `h2`/`h3` com ponto ativo; clicar abre/navega direto para o Sumário.
- **Mobile (`< 1024px`):** régua compacta (`1867 ●`), diagramas ISOTYPE no fluxo normal (zero sobreposição de texto) e barra inferior minimal (`Sumário · Glossário · Tema · Foco`) abrindo **bottom sheets**.

### 4.3 Linha do Tempo Dialética & Explorador ISOTYPE (`/linha-do-tempo/`)

- Duas trilhas sincronizadas em grid suíço (`MARCOS TEÓRICOS` em cima × `MARCOS HISTÓRICOS` embaixo) conectadas por linhas verticais de alinhamento e filtros por categoria.
- Ao clicar em um marco (ex.: `1867 · O Capital`), expande-se na base um **Explorador ISOTYPE** interativo (ex.: blocos geométricos comparando *6h Trabalho Necessário* vs *6h Trabalho Excedente / Mais-Valia*) com link direto para a obra.

### 4.4 Trilhas de Estudo por Perfil & Visão de Grafo (Estilo Obsidian)

- **Trilhas de Estudo (`/trilhas/`):** organizadas por perfil e disponibilidade de tempo — **Total Iniciante**, **Pouco Tempo (15 min/dia)**, **Intermediário** e **Avançado** — exibindo ritmo sugerido, tempo total, pré-requisitos e progresso local do leitor (`IndexedDB`) em cada etapa.
- **Auto-Referência & Orientação no Estudo:** cada texto/verbete declara em frontmatter `pre_requisitos`, `proximo_topico`, `conceitos_chave` e `relacionados`, além de gerar **backlinks automáticos** em build-time ("Mencionado em / Conectado a"). No topo do texto, um bloco discreto indica o que dominar antes (marcando ✓ automaticamente no que o leitor já concluiu localmente); no rodapé, sugere o próximo passo natural.
- **Visão de Grafo (Local & Global `/mapa-do-conhecimento/`):**
  - **Grafo Local (por página):** mostra o conteúdo atual no centro conectado visualmente aos seus pré-requisitos, conceitos essenciais e próximos tópicos.
  - **Grafo Global:** rede interativa completa de textos, trilhas e verbetes (color-coded pelas 6 categorias do Atlas Dialético), com filtros por categoria/nível/perfil, busca de nó, destaque visual do que o leitor já concluiu localmente e visão alternativa em lista 100% acessível por teclado.

---

## 5. Coreografia de Motion & Animações para Foco e Concentração

Animações aqui têm função cognitiva e pedagógica: **orientar espacialmente, reduzir a fadiga visual e dar ritmo à sessão de estudo**.

| Momento | Animação / Transição | Função Cognitiva | Tecnologia |
|---|---|---|---|
| **Home / Acordeão Espacial** | Expansão/retração fluida das 6 pranchas (`460ms cubic-bezier(0.22, 1, 0.36, 1)`) + desenho progressivo das linhas do grafo conceitual | Torna a estrutura do pensamento marxista tangível e navegável | React (`motion/react` `layout`) |
| **Abertura de Texto / Troca de Capítulo** | Transição espacial contínua da prancha/card para o cabeçalho da folha de estudo (`transition:name`) | Elimina "corte seco" de página e mantém senso de localização | Astro View Transitions (`<ClientRouter />`) |
| **Scroll, Régua & Minimapa** | Barra de `3px` na cor da categoria + ponto ativo deslizando suavemente no minimapa geométrico | Dá senso de avanço sem poluir a visão periférica com texto | `IntersectionObserver` + `requestAnimationFrame` seguro |
| **Modo Foco (`F`) + Lanterna de Leitura** | Barra superior e lateral suavizam em `240ms` (`opacity` + `transform`, sem `display: none` brusco). Na **Lanterna de Leitura**, o parágrafo em foco mantém contraste pleno enquanto parágrafos vizinhos reduzem opacidade para `0.45` (retornando a `1` no hover/scroll) | Reduz dispersão ocular em sessões de 30min–2h+ | CSS Transitions + ilha `FocusModeController` |
| **Glossário & Notas de Rodapé** | Popover card com entrada vertical suave (`translateY(6px) → 0`, `180ms`) posicionado por `@floating-ui/react` | Consulta imediata sem perder a linha nem pular o scroll | React + `@floating-ui/react` + `motion/react` |
| **Diagramas ISOTYPE & Videoaulas** | Diagramas (`D — M — D'`, `Mais-Valia`) animam etapa por etapa sob controle do leitor ou ao entrar no viewport (`once: true`); videoaulas abrem em **Media Lightbox** escuro | Quebra a monotonia do texto longo e torna conceitos abstratos concretos | React (`IsotypeDiagram`, `MediaLightbox`) + `motion/react` |
| **Troca de Tema (Papel / Escuro / Sépia)** | Cross-fade de `200ms` apenas em `background-color`, `color` e `border-color` | Conforto ocular imediato conforme a luz do ambiente | CSS custom properties |

> **Regra de Acessibilidade (`prefers-reduced-motion: reduce`):** Todas as animações de acordeão, grafo, revelações de scroll e transições de rota degradam automaticamente para cross-fade instantâneo (`0.01ms`) mantendo intactos todos os anéis de foco e funcionalidades.

---

## 6. Componentes de Estudo (Funcionalidades Preservadas & Aprimoradas)

1. **Sumário Interativo (TOC):** Scroll-spy via `IntersectionObserver`, colapsível por profundidade (`h2`/`h3`), barra de progresso interna, acessível via aba lateral (desktop) ou bottom sheet (mobile) e atalho `T`.
2. **Barra de Progresso de Leitura:** `3px` na cor da categoria, com proteção contra páginas curtas (`docHeight <= 0`), atributo `role="progressbar"` e `aria-valuenow`.
3. **Glossário Contextual (Tooltip + Gaveta):** Sublinhado pontilhado discreto; hover (`180ms`) ou foco abre definição concisa + link para verbete completo; gera **IDs únicos por instância** (ex.: `useId()` no React) para evitar colisão de `id` no DOM quando o termo se repete na página.
4. **Notas de Rodapé Popup:** Padrão *Standard Ebooks* — clicar/focar na nota abre popover inline sem pular para o fim do artigo, mantendo também a seção semântica `.footnotes` no rodapé com links bidirecionais (`role="doc-footnote"`).
5. **Progresso de Estudo & Anotações 100% Locais (LGPD/GDPR):** sem login ou área de membros — preferências em `localStorage`, progresso de leitura ("Continuar de onde parou", capítulos concluídos, trilhas) e grifos/anotações em **IndexedDB** (com exportação/importação de backup `.json`/`.md` e botão de 1 clique para apagar dados locais).
6. **Modo Foco (`F`):** Recolhimento animado da interface, controles de tamanho de fonte/entrelinha, opção de "Lanterna de Leitura" (foco no parágrafo ativo) e persistência em `localStorage`.
7. **Textos Paralelos (Bilíngues):** Alternador de leitura lado a lado ou por parágrafo (`Português / Original`) em obras clássicas selecionadas.
8. **Busca Global (`Cmd/Ctrl + K`):** Modal alimentado por **Pagefind** (índice estático gerado no build, carregado sob demanda), com filtros por categoria, autor, período, nível e tipo.
9. **Blocos Multimídia Didáticos (MDX):** `<VideoCard />` com **click-to-load facade** (carrega `youtube-nocookie.com` somente após clique explícito do leitor, sem vazamento automático de cookies/IP), `<ArchivalFigure />` (imagem com legenda monoespaçada e zoom), `<ConceptDiagram />` (animações interativas passo a passo em React + Motion).

---

## 7. Especificação Técnica Corrigida (Astro 7 + Tailwind 4 + React)

### 7.1 Estrutura de Arquivos Prevista

```text
src/
├── styles/
│   ├── global.css            # @import "tailwindcss"; @custom-variant; @theme; temas
│   ├── prose.css             # Tipografia de leitura longa (19-21px, drop cap, .footnotes)
│   └── textures.css          # Grão sutil de papel SVG, furos de fichário, helpers 3D
├── content/
│   ├── config.ts             # Astro Content Collections + Zod schemas
│   ├── textos/               # .md/.mdx por locale (pt-br/, es/, en/)
│   ├── cursos/
│   ├── glossario/
│   └── analises/
├── components/
│   ├── ui/                   # Button.astro, Badge.astro, Tag.astro, SkipLink.astro
│   ├── layout/               # Header.astro, Footer.astro, DossierSheet.astro
│   ├── reading/              # ArticleHeader.astro, ProgressBar.astro, ChapterNav.astro
│   ├── islands/              # Ilhas React (.tsx) com Motion + Floating UI:
│   │   ├── AtlasAccordionHome.tsx
│   │   ├── ConceptGraph.tsx
│   │   ├── SectionMinimap.tsx
│   │   ├── FocusModeController.tsx
│   │   ├── IsotypeDiagram.tsx
│   │   ├── AnnotationLayer.tsx
│   │   ├── MediaLightbox.tsx
│   │   ├── SearchModal.tsx
│   │   ├── ThemeToggle.tsx
│   │   └── DialecticalTimeline.tsx
└── layouts/
    ├── BaseLayout.astro      # HTML shell, <ClientRouter />, preload de fontes, init tema
    ├── AtlasLayout.astro     # Grid suíço + Acordeão Espacial (Home / Biblioteca)
    └── ReadingLayout.astro   # Régua cronológica + Prosa 680px + Minimapa geométrico
```

### 7.2 Tailwind 4 CSS-First Corrigido (`src/styles/global.css`)

```css
@import "tailwindcss";
@plugin "@tailwindcss/typography";

/* Variantes class-based (obrigatório no Tailwind 4 para toggle manual) */
@custom-variant dark (&:where(.dark, .dark *));
@custom-variant sepia (&:where(.sepia, .sepia *));

:root {
  --color-bg: #faf6ef;
  --color-bg-elevated: #fdfbf7;
  --color-bg-subtle: #f2ebe0;
  --color-desk-bg: #100f0a;
  --color-ink: #1a1918;
  --color-ink-secondary: #3d3a36;
  --color-ink-muted: #5c5751;
  --color-border: #e6dfd5;
  --color-border-strong: #cfc6b8;
  --color-accent: #c41e3a;
  --color-accent-hover: #9b162d;
  --color-accent-ink: #faf6ef;
  --color-focus: #c41e3a;
}

.dark {
  --color-bg: #100f0a;
  --color-bg-elevated: #1a1915;
  --color-bg-subtle: #25231e;
  --color-desk-bg: #0a0907;
  --color-ink: #f5f0eb;
  --color-ink-secondary: #d6d0c8;
  --color-ink-muted: #a8a29a;
  --color-border: #2f2c26;
  --color-border-strong: #47433b;
  --color-accent: #e85d75;
  --color-accent-hover: #f27b90;
  --color-accent-ink: #100f0a;
  --color-focus: #e85d75;
}

.sepia {
  --color-bg: #fbf5e6;
  --color-bg-elevated: #f4ebd6;
  --color-bg-subtle: #ede1c6;
  --color-desk-bg: #1c1812;
  --color-ink: #2c241b;
  --color-ink-secondary: #4a3f33;
  --color-ink-muted: #635647;
  --color-border: #dfd3ba;
  --color-border-strong: #c7b898;
  --color-accent: #a81831;
  --color-accent-hover: #881226;
  --color-accent-ink: #faf6ef;
  --color-focus: #a81831;
}

@theme inline {
  --color-surface: var(--color-bg);
  --color-surface-elevated: var(--color-bg-elevated);
  --color-surface-subtle: var(--color-bg-subtle);
  --color-desk: var(--color-desk-bg);
  --color-ink: var(--color-ink);
  --color-ink-secondary: var(--color-ink-secondary);
  --color-ink-muted: var(--color-ink-muted);
  --color-line: var(--color-border);
  --color-accent: var(--color-accent);
  --color-accent-hover: var(--color-accent-hover);
  --color-accent-ink: var(--color-accent-ink);

  --font-display: "Archivo", "Archivo Black", "Helvetica Neue", Arial, sans-serif;
  --font-serif: "Source Serif 4 Variable", "Source Serif 4", Georgia, serif;
  --font-sans: "IBM Plex Sans", system-ui, -apple-system, sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, monospace;

  --text-body-reading: clamp(1.1875rem, 1.14rem + 0.24vw, 1.3125rem);
  --leading-reading: 1.65;
  --measure-reading: 42.5rem;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### 7.3 Padrões Corrigidos (Prevenção de Bugs da v1.0)

- **Componente dinâmico em Astro (`Button.astro`):** usar `<Tag ...>` (nunca `<{Tag}>`).
- **Seletor de notas de rodapé (`prose.css`):** usar `.footnotes` / `[data-footnotes]` (nunca `:where(footnotes)`).
- **Scoping de tema em `<style>` do Astro:** envolver seletores de estado global com `:global(.dark) .classe`, `:global(.sepia) .classe`, `:global(.focus-mode) .classe`.
- **Cálculo de progresso (`progress.ts`):** proteger contra páginas curtas (`const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 1;`) e medir sobre o container `<article>` para não distorcer com o tamanho do rodapé.
- **IDs de tooltips/popovers:** gerar IDs únicos por instância (`useId()` em React) para suportar múltiplas ocorrências do mesmo termo no texto.

---

## 8. Identidade Visual, Logo & Ilustrações

- **Logomarca:** Símbolo geométrico minimalista de **triângulo dialético aberto na base** (tese/antítese/síntese em processo aberto) + wordmark `estudemarxismo` em **Archivo 700** (ou compacto `EM` para favicon/app icon).
- **Iconografia:** Lucide (`2px` stroke, `currentColor`) para UI + SVGs autorais de inspiração arquivística (clipe de papel, régua de escala no rodapé, seta dialética, marcadores de fichário).
- **Ilustrações & Diagramas:** Linguagem **ISOTYPE Moderna** (referência direta a **Otto Neurath** e Gerd Arntz) combinada com gravura geométrica limpa para retratos/capas — formas planas em `--color-ink` + cores de categoria WCAG validadas, sempre em SVG inline animável.

---

## 9. Checklist de Prontidão para Implementação (Fases 1–4 no GitHub)

- [ ] **Gate Pré-Código (Fase 1.5 — Figma / FigCraft):** Design System/Variables (3 temas + 6 categorias), componentes, telas Desktop/Tablet/Mobile e Design Sign-Off aprovados antes de codificar a UI da Fase 2
- [ ] Scaffold Astro `7.4.14` + Tailwind `4.3.5` + React `19.3.1` (`@astrojs/react`) + Motion `14.14.0` + `@floating-ui/react 0.27.20` + TypeScript `6.0.3` + Pagefind `1.6.0` + ESLint `10.x` (`.npmrc` pinado, `.node-version = 26`, conforme [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md))
- [ ] Fontes OFL self-hosted (`woff2`) em `public/fonts/`: Source Serif 4, IBM Plex Sans/Mono (`latin + latin-ext`) e **Archivo** (`latin` — títulos)
- [ ] `global.css` + `prose.css` com 3 temas (`Papel`, `Arquivo`, `Sépia`) e 6 categorias validados WCAG 2.2 AA/AAA
- [ ] Home **Atlas Dialético** (`AtlasAccordionHome.tsx` + `ConceptGraph.tsx`, desktop vertical + mobile horizontal)
- [ ] `ReadingLayout.astro` (régua cronológica, prosa `19–21px`/`680px`, `SectionMinimap.tsx`, barra flutuante de foco)
- [ ] Coreografia de View Transitions (`<ClientRouter />`), Modo Foco "Lanterna de Leitura", Glossário/Footnotes popover, `IsotypeDiagram` e `MediaLightbox`
- [ ] Linha do Tempo Dialética (`/linha-do-tempo/`) com trilhas sincronizadas e Explorador ISOTYPE
- [ ] Auditoria automatizada: `npm run lint`, `astro check`, `npm audit`, `axe-core` (WCAG 2.2 AA) e Lighthouse CI
- [ ] Deploy contínuo via **Cloudflare Workers (Static Assets)** + Workers Builds (`wrangler.jsonc`, preview por branch + domínio `estudemarxismo.com.br`)
