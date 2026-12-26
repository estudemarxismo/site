---
feature: destacar-na-timeline
status: implementado
issue: "#28"
spec: docs/specs/destacar-na-timeline.md
telas:
  - linha-do-tempo
  - explorador-isotype
data: 20/12/2026
---

# UX — destacar-na-timeline (marco automático na Linha do Tempo)

> **Status do documento:** `implementado` — aprovado no **GATE 1** (PO, 20/12/2026) junto com a spec
> `docs/specs/destacar-na-timeline.md` (PR #82, branch `docs/spec-issue-28-destacar-na-timeline`, head
> `f60a562`) e implementado no PR #87 (merge squash `1a0e692`, 21/12/2026). Onde a spec delega decisão
> ao `@ui-ux` (**spec §9 D2**), este documento **decide** e o PO ratificou no GATE 1.

> **Resumo para o GATE 1 (4 linhas):**
>
> 1. **Zero string nova para o leitor** — o marco derivado reusa o card, a lista mobile, o painel "Síntese
>    Visual" e o Explorador ISOTYPE existentes, sem componente, token, rota, JS ou estado de carregamento novos.
> 2. **Sem selo visual** (`Obra`/`Automático`) para o marco derivado (**D2**): mesma anatomia de card do
>    explícito; o CTA mantém `Ler obra completa` com a seta **decorativa** (`ArrowRight`, `aria-hidden`) já
>    renderizada em `DialecticalTimeline.tsx:157`.
> 3. **Dedupe é invisível:** quando já existe marco explícito ligado ao texto, o leitor vê **um** card — o
>    explícito —, no mesmo ano, com a contagem inalterada e sem placeholder de "marco suprimido".
> 4. **Erro só existe no build:** frontmatter inválido derruba `astro check`/`build`/`npm test` (Zod) e o CI
>    segura o merge; não há estado de erro, vazio ou *fallback* novo no cliente.

## 0. Contexto · Issue · spec · telas afetadas

- **Issue:** [`#28`](https://github.com/estudemarxismo/site/issues/28)
- **Spec:** `docs/specs/destacar-na-timeline.md` (PR #82; head `f60a562`) — `risco_provisorio: alto` ·
  `risco_efetivo: alto` (fixado pelo `@sec`, rodada 2 — 21/12/2026) · `contrato_cross_repo: true`
- **Telas / componentes afetados:**
  - `/linha-do-tempo/` — `src/pages/linha-do-tempo/index.astro:20-98` (montagem dos `milestones`), `:149`
    (ilha `DialecticalTimeline` com `client:load`), `:151-172` (índice `<noscript>`)
  - **Trilho desktop — Marcos Teóricos** — `src/components/islands/DialecticalTimeline.tsx:615-978`; card
    `:697-749`; seleção/hash `:294-328`; teclado `:346-380`; contador `:562-571`
  - **Lista mobile (acordeão)** — `DialecticalTimeline.tsx:984-1092`; botão do item `:1025-1070`;
    Explorador inline `:1072-1084`
  - **Painel "Síntese Visual" + Explorador ISOTYPE** — `ExplorerPanelBody`
    `DialecticalTimeline.tsx:29-186`; painel `:959-976`; `src/components/islands/TimelineIsotypeExplorer.tsx`
  - **Dados (build-only)** — `src/lib/timeline-milestones.ts` (`novo`, spec §3.1) consumido por
    `index.astro`; tipos em `src/lib/timeline.ts:18-42`; contrato `textoSchema` 1.5.0 (`destacar_na_timeline`,
    `timeline_meta` — spec §2.1)
- **Público:** leitor do portal (`/linha-do-tempo/`) em leitura longa — mobile 320–767 px, tablet/desktop
  ≥ 768 px; 3 temas (Papel · Arquivo · Sépia); teclado e leitor de tela.
- **Fora do escopo deste doc:** formulário no CMS (spec D3), `analises`/`trilhas` como fonte (D4), grafo
  (spec R8), ordenação/filtros/dedupe (spec R3/R10), estado vazio global da página (pendência U4 do
  [`site-publico.md`](./site-publico.md)).
- **Piloto aprovado no GATE 1 (spec D1, decidida pelo PO em 20/12/2026):**
  `a-guerra-civil-na-franca` (`src/content/textos/pt-br/a-guerra-civil-na-franca.mdx:7-9` — `ano: 1871`,
  `categoria_principal: historia-movimentos` —, flag + `timeline_meta`) e `manifesto-do-partido-comunista`
  (flag, mas já citado em `1848-manifesto-comunista.json:14` ⇒ deduplicado).

### O que muda para o leitor — e o que não muda

| Superfície | Hoje | Com a feature |
| :--- | :--- | :--- |
| Trilho desktop · Marcos Teóricos | cards dos JSON explícitos (`index.astro:20-98`) | o derivado entra na **coluna do `ano` do texto** com a anatomia exata de card: `ano` · `shortTitle` · `subtitle` (`DialecticalTimeline.tsx:727-748`) |
| Lista mobile | acordeão por ano (`:990-1091`) | o mesmo item; `data-mobile-milestone="<id do texto>"` (`:1027`) |
| Painel "Síntese Visual" | `ExplorerPanelBody` + ISOTYPE (`:29-186`) | o mesmo painel; heading = `isotype.titulo_explorador` (custom de `timeline_meta` ou fallback `{ano} · {shortTitle}`) |
| Contador / filtros | `12 marcos` (hoje: 7 teóricos · 5 históricos) | `13 marcos · 8 teóricos · 5 históricos` com o piloto; o derivado é filtrado por `categoria_principal` (`timeline.ts:79-86`) |
| Deep-link `#` | `#<slug do marco>` | `#<id do texto>` (ex.: `#a-guerra-civil-na-franca`) — spec R4/B11 |
| Índice `<noscript>` | lista os 12 (`index.astro:151-172`) | lista os 13: usa `milestones`, já inclui o derivado (spec B13) |
| Card, componente, token, rota, JS, loading | — | **nenhum novo** (spec §3.2, §8 A11y) |

## 1. Fluxo do usuário (Mermaid; caminhos de erro)

### 1.1 Jornada do leitor

```mermaid
flowchart TD
    A["Leitor abre /linha-do-tempo/ (ou com #slug)"] --> A1{"Hash casa com milestones[].slug? (timeline.ts:113-130)"}
    A1 -- "sim" --> B["Abre no marco do hash (derivado ou explícito)"]
    A1 -- "não / sem hash" --> A2["Abre em 1867-o-capital-livro-1 (padrão), sem mensagem"]
    A2 --> B
    B --> C["Trilho: derivado na coluna do ano, trilha Marcos Teóricos (lista mobile idem)"]
    C --> D{"Filtro de categoria ativo?"}
    D -- "Todos" --> E["visibleMilestones"]
    D -- "Categoria X" --> F["filterMilestonesByCategory por categoria_principal"]
    F --> G{"visibleMilestones = 0?"}
    G -- "sim" --> H["Estado vazio do filtro (pendência herdada — site-publico §3, não criada aqui)"]
    G -- "não" --> E
    E --> I["Seleciona o card: clique ou Enter/Espaço; setas ← → ↑ ↓ Home End no trilho"]
    I --> J["Hash vira #id-do-texto (history.replaceState, :303)"]
    J --> K["Painel Síntese Visual: heading ISOTYPE, resumo, Autor/Conceito/Publicação/Impacto, ISOTYPE"]
    K --> L["CTA Ler obra completa → /estudo/slug/"]
    K --> M{"Existe marco no mesmo ano na trilha oposta?"}
    M -- "sim" --> N["Selo Par dialético no card + chip Sincronia dialética no painel"]
    M -- "não" --> K
```

### 1.2 Elegibilidade e build (onde nascem os erros)

```mermaid
flowchart TD
    T["Texto MDX com destacar_na_timeline: true"] --> V{"textoSchema 1.5.0 (Zod) válido?"}
    V -- "não: timeline_meta sem a flag, chave extra, explorador_isotype inválido, tipo errado" --> X["BUILD_ERROR — astro check / build / npm test vermelhos; o CI segura o merge e nenhuma versão quebrada é publicada"]
    V -- "sim" --> E{"publicado ∧ idioma = pt-br ∧ id ∉ relacionados dos explícitos? (spec R2/R3)"}
    E -- "não: rascunho, arquivado, excluído, es/en ou dedupe" --> Z["Nenhum marco derivado é emitido — silencioso: sem estado vazio, sem aviso ao leitor"]
    E -- "sim" --> M["Marco derivado: slug = texto.id, year = texto.ano, track = teorico, primaryCta = /estudo/slug/"]
    M --> S["sortMilestonesChronologically (ano ↑ → teorico antes de historico → título pt-BR)"]
    S --> P["/linha-do-tempo/: trilho, lista mobile, painel, contador, índice noscript"]
```

- **Caminho feliz:** abre `/linha-do-tempo/` → o derivado aparece na coluna do ano (`1871`), fileira
  **Marcos Teóricos**, com `ano` · `shortTitle` · `subtitle` → seleciona (clique, Enter/Espaço ou setas ← →
  ↑ ↓, Home/End) → hash `#<id do texto>` → painel "Síntese Visual" com resumo, metadados, ISOTYPE e CTA
  `Ler obra completa` → `/estudo/<slug>/`. No mesmo ano, o par da trilha oposta (`1871-comuna-de-paris`) ganha
  `Par dialético` nos dois cards e entra em "Sincronia dialética" no painel (spec R10, B4).
- **Caminho de erro — frontmatter inválido:** `timeline_meta` sem a flag, chave desconhecida (`.strict()`),
  `explorador_isotype` inválido ou tipo errado ⇒ `BUILD_ERROR` no `schemas`/`site` (spec §2.3). O leitor
  **não** vê estado degradado: a versão não é publicada; quem edita vê o path do erro no `astro check`/`build`.
- **Caminho de erro — texto não elegível:** `status` ≠ `publicado`, `idioma` ≠ `pt-br` ou flag ausente ⇒
  nenhum marco; **nada** aparece ou desaparece no lugar (nenhum placeholder "marco indisponível").
- **Caminho de erro — dedupe:** se o texto já é citado em `relacionados` de um marco explícito, o derivado
  não é emitido; o leitor vê só o explícito (ver §1.3).
- **Caminho de erro — hash inexistente:** `#<slug>` desconhecido (inclusive o `id` de um texto deduplicado,
  ex.: `#manifesto-do-partido-comunista`) cai no marco padrão `1867-o-capital-livro-1` sem mensagem —
  comportamento atual de `resolveInitialMilestoneSlug` (`timeline.ts:113-130`); decisão em §7 U1.
- **Caminho de erro — filtro sem resultado:** estado herdado do retro-UX (`site-publico.md` §3: `Nenhum marco
  nesta categoria.` + `Limpar filtros`); a feature não cria nem agrava — o derivado só **soma** a uma categoria.
- **Sem JS:** o índice `<noscript>` (`index.astro:151-172`) usa `milestones` e lista o derivado; nada depende
  de JavaScript para descobrir o marco (spec B13).

### 1.3 Dedupe — o que o leitor vê (o explícito vence, sem segundo cartão)

| Cenário | Dados | O leitor vê |
| :--- | :--- | :--- |
| Só explícito (hoje) | `.json` em `src/content/timeline/` sem texto com flag | 1 card, no ano do `.json` — idêntico a hoje |
| Só derivado | texto publicado `pt-br` com `destacar_na_timeline: true`, `id` não citado por explícito | 1 card na coluna `texto.ano`, trilha Marcos Teóricos; `shortTitle` de `timeline_meta.titulo_curto ?? texto.titulo_curto ?? texto.titulo` |
| **Flag + explícito citando o texto** (dedupe) | `manifesto-do-partido-comunista` ∈ `relacionados` de `1848-manifesto-comunista.json:14` | **um card só — o explícito**: `1848` · `Manifesto Comunista` · `Marx & Engels`. Sem selo, sem placeholder, contagem não sobe, não existe card `#manifesto-do-partido-comunista` |
| Mesmo ano, explícito **não** cita o texto | `1871-comuna-de-paris.json` (historico) + derivado `a-guerra-civil-na-franca` (teorico) | **dois cards** em trilhas opostas do mesmo ano ⇒ `Par dialético` nos dois + chip `Sincronia dialética` no painel (spec B4/R10) |

- O explícito mantém **sua** identidade: `slug`, título, `subtítulo`, `local_publicacao`, ano e CTA saem do
  `.json` — o `titulo_curto`/`timeline_meta` do texto **não** sobrescrevem o card explícito.
- O CTA do explícito continua sendo o `primaryCta` já calculado (`index.astro:52-64`): `Ler obra completa` →
  `/estudo/<texto-citado>/`.
- **Invariantes para o `@dev` (spec §8):** `[data-milestone-slug="manifesto-do-partido-comunista"]` e
  `[data-mobile-milestone="manifesto-do-partido-comunista"]` **não existem** (contagem 0);
  `[data-milestone-slug="a-guerra-civil-na-franca"]` e `[data-mobile-milestone="a-guerra-civil-na-franca"]`
  existem **1×** cada; contador com o piloto = `13 marcos` (não 14). Nenhum `data-*` novo: os atributos
  existentes já recebem `item.slug` (= `texto.id`, spec R4).

## 2. Componentes e Design System (reusar X; novo só justificado; tokens)

| Elemento | Componente reutilizado | Tokens (`design-tokens.json` v2.3.0 / `global.css`) | Observação |
| :--- | :--- | :--- | :--- |
| Card do marco — trilho desktop | `button` de `DialecticalTimeline` (`src/components/islands/DialecticalTimeline.tsx:697-749`) | `--color-bg-elevated`, `--color-border-strong`, `--color-ink`, `--color-ink-muted`, `--cat-{token}-text`, `--cat-{token}-bg` (via `color-mix` a 9% no selecionado, `:713`), `--shadow-card`, `--duration-micro` | anatomia idêntica ao explícito: ano mono · `shortTitle` 13 px semibold · `subtitle` 11 px muted; `border-2` quando `aria-pressed="true"`; `data-milestone-slug={id do texto}` |
| Card do marco — lista mobile (acordeão) | `DialecticalTimeline.tsx:1025-1070` | idem + `--color-bg-subtle` | `min-h-14` (56 px), `aria-expanded`, `data-mobile-milestone={id}`, `+`/`−` decorativo (`aria-hidden`) |
| Painel "Síntese Visual" | `ExplorerPanelBody` (`:29-186`) + `<motion.section>` (`:959-976`) | `--color-bg-elevated`, `--color-border-strong`, `--shadow-card`, `--color-ink-secondary` | `aria-label="Síntese Visual: {título}"` (`:965`); `key={activeMilestone.slug}` re-anima a troca — `useReducedMotion` desliga fade/y (`:962-964`) |
| CTA primário | `<a data-testid="explorer-primary-cta">` (`:150-159`) | `--color-ink` (fundo), `--color-bg` (texto), hover `--color-accent` / `--color-accent-ink` | rótulo `Ler obra completa` + `ArrowRight` **decorativo** (`aria-hidden="true"`, `:157`); `min-h-11` (44 px); `href` = `/estudo/<slug>/` calculado por `resolveNodeHref` (spec R6) |
| Explorador ISOTYPE | `TimelineIsotypeExplorer` (`src/components/islands/TimelineIsotypeExplorer.tsx`) | `--cat-{token}-text/bg`, `--color-ink`, `--color-ink-secondary` | 3 variantes (`workday` · `polarity` · `sequence`); custom vem de `timeline_meta.explorador_isotype`, senão `buildFallbackIsotype` (`src/lib/timeline.ts:180-209`) |
| Filtros de categoria | `TIMELINE_CATEGORY_FILTERS` (`timeline.ts:53-67`) + botões `aria-pressed` (`DialecticalTimeline.tsx:512-559`) | `--cat-{token}-bg/ink`, `--color-border-strong`, `--color-bg-elevated` | o derivado entra pelo `categoria_principal` do texto (spec R5); `História & Movimentos` passa a listar o derivado de 1871 junto com a Comuna |
| Contador | `<p aria-live="polite" data-testid="timeline-count">` (`:562-571`) | `--color-ink-muted` | `12 marcos` → `13 marcos` com o piloto (spec R12; E2E `tests/e2e/timeline.spec.ts:121-123`) |
| Navegação anterior/próximo | botões `:573-608` | `--color-border-strong`, `--color-ink-secondary`, `--color-bg-elevated` | o derivado entra na ordem cronológica (spec R10) |
| Sincronia dialética | chips `:107-129` + `findSynchronizedMilestoneSlugs` (`timeline.ts:150-171`) | `--color-border-strong`, `--color-bg`, `--color-ink` | par 1871: derivado `teorico` × `1871-comuna-de-paris` `historico` (spec R10/B4) |
| Conceitos-chave / obras relacionadas | chips e links `:131-146`, `:161-172` | `--color-bg-subtle`, `--color-border-strong` | resolvidos no grafo; `type === 'timeline'` sai de `relatedWorks` (spec R5/B16) |
| Índice sem JS | `<noscript>` (`src/pages/linha-do-tempo/index.astro:151-172`) | `--color-bg-elevated`, `--color-border-strong`, `--color-ink-muted` | lista `milestones` ⇒ já inclui o derivado (spec B13) |
| Casca | `BaseLayout`, `SiteHeader`, `SiteFooter`, `Breadcrumbs` | — | inalterados |

- **Componente novo:** `nenhum`. Sem selo/badge, sem card, sem modal, sem variante nova de ISOTYPE.
- **Token novo:** `nenhum`. `--cat-{token}-*` já cobre a categoria do derivado nos 3 temas (contraste medido
  em `design-tokens.json`: `lightText` 5.23–10.21:1 · `darkText` 7.26–12.53:1 · `sepiaText` 5.92–10.52:1);
  `--color-ink` (15.70 / 16.94 / 14.04:1) e `--color-ink-muted` (5.14 / 7.58 / 6.54:1) já cobrem card e
  painel. `--color-border-strong` é o mínimo para borda de controle (≥ 3:1 — SC 1.4.11); `--color-border`
  fica só nos divisores decorativos.
- **Decisão D2 (spec §9) — sem selo visual para o marco derivado; CTA confirmado.**
  - **Selo:** não. (1) Não há ação diferente para o leitor: o card leva ao mesmo painel e o CTA já diz
    "obra"; (2) o canto superior direito do card já é ocupado pelo selo condicional `Par dialético`
    (`:734-741`) — um segundo selo disputa o espaço e pode quebrar a linha do ano em 14,5 rem; (3) o nome
    acessível do card é o próprio texto do botão — um selo novo é lido em cada card derivado, ruído
    recorrente no leitor de tela; (4) "derivado × explícito" é informação de curadoria/auditoria (o
    histórico git e o `.json` explícito dizem isso, spec §5 R), não do domínio do leitor; (5) mantém a
    promessa de "nenhum componente novo" (spec §8 A11y).
  - **CTA:** rótulo `Ler obra completa` (texto limpo) + ícone `ArrowRight` decorativo — atende ao
    "Ler obra completa →" da Issue sem duplicar a seta no texto e sem anunciar "seta para a direita" no
    leitor de tela. O componente já renderiza exatamente assim (`:150-159`), com `min-h-11` e
    `data-testid="explorer-primary-cta"`.
- **Decisão de exibição — `timeline_meta` é curadoria, não layout:** os 5 campos só trocam **texto** em
  slots existentes (`Autor:`, `Conceito:`, `Publicação:`, `Impacto:`, heading do painel, `titulo_explorador`
  do ISOTYPE). Nenhum campo cria bloco, ícone, aba ou linha nova. A ausência de todos eles ainda renderiza
  o painel completo (spec R5).

## 3. Matriz de estados (tela/bloco × Loading · Empty · Error · Success)

| Tela / bloco | Loading | Empty | Error | Success |
| :--- | :--- | :--- | :--- | :--- |
| **Trilho desktop · Marcos Teóricos** (`DialecticalTimeline.tsx:615-978`; card `:697-749`) | `N/A` — HTML pré-renderizado no build (SSG + ilha `client:load`); o card derivado já vem no HTML, sem skeleton e sem layout shift | `N/A` nesta feature — a ausência de derivados não é vazio: a trilha mostra só os explícitos, idêntica a hoje. Zero marcos na página é a pendência U4 do `site-publico.md` (`Nenhum marco histórico publicado ainda.` + CTA `Explorar o acervo`) | `N/A` no cliente — página estática sem `fetch`; frontmatter inválido derruba `astro check`/`build`/`npm test` (spec §2.3) e o CI segura o merge; o leitor nunca vê estado parcial | card derivado na coluna do `ano`, fileira de cima, `ano` · `shortTitle` · `subtitle`; selecionado ganha `border-2` + `aria-pressed="true"`; `Par dialético` quando sincroniza |
| **Lista mobile (acordeão)** (`:984-1092`; botão `:1025-1070`) | `N/A` — SSG; o item vem no HTML | `N/A` — mesma regra: sem derivado a lista é idêntica a hoje; zero marcos na página = U4 herdada | `N/A` no cliente (build-only, como acima) | item com `{categoriaShortTitle} · Teórico`, `{ano} · {shortTitle}`, `{subtitle}`; toque expande o Explorador inline (`aria-expanded="true"`), toque de novo fecha (`:1029-1035`) |
| **Painel "Síntese Visual" + Explorador ISOTYPE** (`:29-186`, `:959-976`) | `N/A` — o painel é renderizado junto com a página | `N/A` — só existe com marco selecionado (derivado ou explícito); nunca há painel "vazio" | `N/A` no cliente; `timeline_meta.explorador_isotype` inválido ⇒ build vermelho (spec B7), nunca diagrama quebrado | heading `isotype.titulo_explorador`; resumo; `Autor:` `Conceito:` `Publicação:` `Impacto:`; ISOTYPE (custom ou fallback `sequence`); CTA `Ler obra completa`; `aria-label="Síntese Visual: {título}"` |
| **Filtros por categoria + contador** (`:512-571`) | `N/A` — SSG | categoria sem marcos: copy herdada do retro-UX (`Nenhum marco nesta categoria.` + `Limpar filtros`, `site-publico.md` §3/§4.2) — não implementada nesta feature; o derivado só **soma** marcos | `N/A` no cliente | o filtro `categoria_principal` inclui o derivado; contador em `aria-live="polite"` passa a `13 marcos · 8 teóricos · 5 históricos` com o piloto; `aria-pressed` no botão ativo |
| **Sincronia dialética** (`timeline.ts:150-171`; chips `:107-129`) | `N/A` — cálculo em render | `N/A` — sem par no ano/trilha oposta, o bloco "Sincronia dialética" simplesmente não renderiza (`:107`) | `N/A` no cliente | par 1871: selo `Par dialético` nos dois cards (`:734-741`, `:918-925`) + chip `1871 · Comuna de Paris (Histórico)` no painel do derivado (e o inverso no painel da Comuna) |
| **Deep-link `#<slug>`** (`:312-328`, `timeline.ts:113-130`) | `N/A` — resolução síncrona na hidratação; HTML já vem com o marco padrão | `N/A` | hash desconhecido (inclusive `#manifesto-do-partido-comunista`, texto deduplicado) ⇒ cai no padrão `1867-o-capital-livro-1` **sem mensagem** (ver §7 U1) | `#a-guerra-civil-na-franca` abre com o derivado selecionado e o card centralizado no trilho (`:282-289`) |
| **Índice sem JS `<noscript>`** (`index.astro:151-172`) | `N/A` | `N/A` — com zero marcos o índice não aparece (bloco só renderiza com `milestones`) | `N/A` | lista `{ano} · Marco Teórico · {categoryTitle}` / `{title}` / `{summary}` com o derivado incluído (contagem do título = 13) |
| **Trilha sem marcos automáticos (estado atual)** | `N/A` — SSG | **não é estado vazio:** nenhum selo, aviso ou placeholder indica ausência de derivados; a página é pixel a pixel a de hoje (12 marcos) | `N/A` | idêntica a hoje — é o estado de regressão que o E2E atual já cobre (`tests/e2e/timeline.spec.ts:11-60`) |
| **Mistura explícitos + automáticos** | `N/A` — SSG | `N/A` | `N/A` | ordem única `sortMilestonesChronologically` (`timeline.ts:69-77`): ano ↑ → `teorico` antes de `historico` → título `pt-BR`; derivado e explícito do mesmo ano em fileiras opostas; filtros/contador/navegação enxergam os dois |
| **Dedupe (explícito vence)** (spec R3) | `N/A` — decidido no build (`src/lib/timeline-milestones.ts`) | `N/A` — nenhum card "suprimido" ou aviso | `N/A` | um único card: o explícito (`1848 · Manifesto Comunista`), contagem 13 (não 14), `#manifesto-do-partido-comunista` não existe (§1.3) |
| **Texto não elegível** (rascunho/arquivado/excluído/`es`/`en`/flag `false`) (spec R2) | `N/A` | **nunca aparece** — não há estado vazio nem placeholder; o leitor não vê diferença nenhuma | `N/A` | silêncio total: a página é idêntica à de hoje |
| **Build / validação do frontmatter** (para quem edita, não para o leitor) (`estudemarxismo/schemas` + `site`) | `N/A` | `N/A` | `BUILD_ERROR`: `path ['timeline_meta']` → `timeline_meta exige destacar_na_timeline: true`; `unrecognized_keys` apontando a chave; issue em `['timeline_meta','explorador_isotype','horas_necessarias']`; erro de tipo (spec §2.3 B5–B7) — `astro check`/`build`/`npm test` vermelhos, CI segura | `textoSchema` aceita o payload; marco derivado emitido (ou deduplicado); testes de unit/E2E verdes (spec §8) |

## 4. Microcopy (títulos, labels, placeholders, botões, validações, erros)

> **Placeholder:** `N/A` — a feature não introduz campo de entrada, busca ou formulário; a interação é só
> seleção por botões/links existentes (cards, filtros, setas, CTA).

### 4.1 Textos do marco derivado — todos reutilizados (zero string nova para o leitor)

| Elemento | Texto (pt-BR) | Origem / observação |
| :--- | :--- | :--- |
| Card desktop — ano | `{ano}` (ex.: `1871`) | `formatYearSpan` (`timeline.ts:173-178`); `endYear` é `undefined` no derivado ⇒ só o ano |
| Card desktop — título | `{shortTitle}` (ex.: `A Guerra Civil na França`) | `timeline_meta.titulo_curto ?? texto.titulo_curto ?? texto.titulo` (spec R5) |
| Card desktop — subtítulo | `{subtitle}` (ex.: `Karl Marx`) | `autores` via `formatAuthorsList` (`Ana e Bruno` · `Ana, Bruno e Carla`) ou `autor`; é o mesmo padrão dos teóricos explícitos (`Karl Marx`, `Marx & Engels`, `V. I. Lênin`, `Antonio Gramsci`, `Frantz Fanon`) |
| Card desktop — selo | **nenhum** (decisão D2) | só o selo existente `Par dialético` (`:734-741`) quando sincroniza |
| Card mobile — eyebrow | `{categoryShortTitle} · Teórico` (ex.: `História · Teórico`) | `:1046-1054`; `categoryShortTitle` vem de `CATEGORY_META` |
| Card mobile — linha do título | `{ano} · {shortTitle}` (ex.: `1871 · A Guerra Civil na França`) | `:1055-1057` |
| Painel — eyebrow | `Síntese Visual · {categoryTitle}` / `Marco Teórico` (ex.: `Síntese Visual · História & Movimentos` / `Marco Teórico`) | `:51-62` |
| Painel — H2 | `{isotype.titulo_explorador}` — custom de `timeline_meta.explorador_isotype.titulo_explorador` ou fallback `{ano} · {shortTitle}` (ex.: `1871 · A Guerra Civil na França`) | `:64-66`; `buildFallbackIsotype` recebe `${ano} · ${shortTitle}` (`index.astro` — spec R7) |
| Painel — resumo | `{texto.resumo}` | `:68-70` |
| Painel — labels (teórico) | `Autor:` · `Conceito:` · `Publicação:` · `Impacto:` | `:44`, `:72-105` |
| Painel — `Autor:` | `{subtitle}` (ex.: `Karl Marx`) | spec R5 |
| Painel — `Conceito:` | `timeline_meta.conceito_destaque` ?? títulos de `conceitos_chave` unidos por ` · ` ?? `{categoryTitle}` | spec R5/B9; ver guia editorial §4.5 |
| Painel — `Publicação:` | `timeline_meta.local_publicacao` ?? `{ano}` (ex.: `1871`) | spec R5; sem "não informado" |
| Painel — `Impacto:` | `timeline_meta.impacto` ?? `CATEGORY_META[categoria].description` (ex.: `Comuna, Internacionais, revoluções e experiências do movimento operário.`) | spec R5 |
| Painel — `Sincronia dialética:` | chips `{ano} · {shortTitle} (Teórico)` e `{ano} · {shortTitle} (Histórico)` | `:107-129` — existente |
| Painel — `Conceitos-chave:` | chips com `{conceito.title}` | `:131-146` — existente |
| Painel — CTA primário | `Ler obra completa` + `→` decorativo | `:150-159`; `aria-hidden` na seta; href `/estudo/<slug>/` (spec R6) |
| Painel — links secundários | `{título} →` (até 2) | `:161-172` — existente |
| `aria-label` da seção do painel | `Síntese Visual: {título}` | `:965` — existente |

### 4.2 Explorador ISOTYPE de fallback (derivado sem `timeline_meta.explorador_isotype`)

Textos fixos de `buildFallbackIsotype` (`src/lib/timeline.ts:180-209`), variante `sequence` — **já existem**:

| Campo | Texto (pt-BR) |
| :--- | :--- |
| `titulo_explorador` | `{ano} · {shortTitle}` (ex.: `1871 · A Guerra Civil na França`) |
| Etapa 1 | `Contexto Material` / `Condições históricas` — nota: `Condições materiais e sociais em torno deste marco de {categoryTitle}.` |
| Etapa 2 | `Elaboração Crítica` / `Produção teórica` — nota: `Articulação entre análise teórica e experiência concreta da classe trabalhadora.` |
| Etapa 3 | `Legado Dialético` / `Desdobramentos` — nota: `Repercussões duradouras no pensamento marxista e nos movimentos sociais.` |

Com `timeline_meta.explorador_isotype` preenchido, **todos** os textos do diagrama (título, rótulos, notas,
síntese) são conteúdo do frontmatter — o `@dev` não os reescreve.

### 4.3 Textos existentes que **não** mudam

| Elemento | Texto |
| :--- | :--- |
| Contador | `{n} marcos · {t} teóricos · {h} históricos` (singular/plural já tratados, `:567-570`) — com o piloto: `13 marcos · 8 teóricos · 5 históricos` |
| Índice sem JS | `Índice completo de marcos ({n})` — com o piloto: `Índice completo de marcos (13)` |
| Cabeçalho do trilho | `Marcos Teóricos (acima) × Marcos Históricos (abaixo)` · `Use clique, arraste ou setas ← → do teclado para navegar` |
| Rótulos de trilha | `Marcos Teóricos` · `Marcos Históricos` · `Marco Teórico` / `Marco Histórico` (chip `Teórico` / `Histórico`) |
| Filtros | `TIMELINE_CATEGORY_FILTERS` (`timeline.ts:53-67`): `Todos` · `Materialismo` · `Economia` · `Dialética` · `História` · `Teoria Crítica` · `Colonial` |
| Vazio do filtro (herdado) | `Nenhum marco nesta categoria.` + `Limpar filtros` |
| Vazio global (herdado) | `Nenhum marco histórico publicado ainda.` + `A linha do tempo é montada a partir dos marcos do acervo.` + CTA `Explorar o acervo` |
| Navegação | `Marco anterior` · `Próximo marco` · `Rolar linha do tempo para a esquerda` / `para a direita` |

### 4.4 Validação em build (mensagem para quem edita o MDX — não é UI do leitor)

| Caso (spec §2.3) | Texto final | Onde aparece |
| :--- | :--- | :--- |
| `timeline_meta` preenchido com a flag ausente/`false` | `timeline_meta exige destacar_na_timeline: true` (`path: ['timeline_meta']`) | issue do Zod em `astro check`/`build`/`npm test` |
| Chave desconhecida em `timeline_meta` (ex.: `titulo_corto`, `href`, `slug`) | mensagem nativa do Zod `unrecognized_keys` apontando a chave — **sem tradução nem wrapper no `site`** | idem |
| `timeline_meta.explorador_isotype` inválido (ex.: `workday` com `horas_necessarias >= total_horas`) | issue do `timelineIsotypeSchema` em `path: ['timeline_meta','explorador_isotype','horas_necessarias']` | idem |
| `destacar_na_timeline` não booleano / `timeline_meta` não objeto | erro de tipo do Zod no campo | idem |

### 4.5 Guia editorial para `timeline_meta` (conteúdo, não UI — referência para quem escreve o MDX)

- `titulo_curto`: mirar **≤ 28 caracteres** (os `titulo_curto` explícitos vão de 15 a 24). O card tem
  `minmax(14.5rem, 1fr)`; um valor longo quebra mais linhas e, como o grid é `items-stretch`, cresce a coluna
  inteira. `min(2)` do schema é só o piso — o teto é editorial.
- `conceito_destaque`: **preencher quando `conceitos_chave` tiver mais de 2 itens**; senão o slot `Conceito:`
  mostra a lista inteira unida por ` · ` (o piloto tem 4 conceitos). Mirar ≤ 40 caracteres.
- `local_publicacao`: preencher no formato dos explícitos (`Londres, fev. 1848`, `Paris, mar.–mai. 1871`);
  sem ele o slot mostra só `1871` (redundante com o ano, mas previsto na spec R5 — ver §7 U3).
- `impacto`: frase curta (≤ 60 caracteres) no tom dos explícitos (`Síntese programática do materialismo histórico`).
- `explorador_isotype`: só quando houver diagrama próprio; sem ele o fallback `sequence` (3 etapas) já cobre.
- Nunca escrever `href`, `slug`, `ano`, `categoria`, `relacionados` em `timeline_meta` — o build rejeita (`.strict()`).

## 5. Acessibilidade WCAG 2.2 AA (foco, teclado/Esc, aria-*, contraste, reduced-motion)

- **Foco:** o card derivado é **mais um** `button[aria-pressed]` na ordem natural do DOM (ano ↑ → teórico
  antes de histórico → título `pt-BR`, `timeline.ts:69-77`) — nenhum salto de foco, nenhum `tabindex` novo. Foco
  visível `2px solid var(--color-focus)` / `offset 3px` (`global.css:301-304`), preservado nos 3 temas
  (`--color-focus`: `#9e1526` Papel · `#e85d75` Arquivo · `#a81831` Sépia). Skip link `Pular para o conteúdo`
  continua o primeiro focável (`SiteHeader.astro:21-26`). Ordem de tabulação no desktop: filtros → `Marco
  anterior`/`Próximo marco` → setas de rolagem → cards (teóricos) → cards (históricos) → painel (CTA, links,
  ISOTYPE); no mobile o trilho fica `hidden` e a ordem é filtros → lista vertical → Explorador inline.
- **Teclado:** `Enter`/`Espaço` ativam o card (é `<button>` nativo); no trilho, `← → ↑ ↓` navegam marco a
  marco e movem o foco para o card seguinte (`handleTrackKeyDown`, `:346-380`); `Home`/`End` vão ao primeiro/último;
  na lista mobile, `Enter`/`Espaço` alternam `aria-expanded`; dentro do ISOTYPE os controles têm `role="button"`,
  `aria-pressed`, `tabIndex={0}` e `onKeyDown` (`TimelineIsotypeExplorer.tsx:212-213, 253, 261, 544-545, 565, 573, 766-767, 805, 813`).
  **Nenhum atalho novo**, nenhum modal, nenhuma armadilha de foco; `Esc` não tem o que fechar (N/A).
- **ARIA:** `aria-pressed` no card selecionado (`:703`, `:887`); `aria-expanded` no item mobile (`:1028`);
  contador em `aria-live="polite"` (`:563`); seção do painel com `aria-label="Síntese Visual: {título}"`
  (`:965`); filtros em `role="group" aria-label="Filtrar marcos por categoria"` com `aria-pressed` (`:512-532`);
  setas de rolagem e de passo com `aria-label` (`:585`, `:602`, `:634`, `:645`); SVGs decorativos com
  `aria-hidden="true"`. **Não** adicionar `aria-label` ao card: o nome acessível é o conteúdo do botão
  (`{ano} {shortTitle} {subtitle}` [+ `Par dialético`]), igual ao dos explícitos — e é justamente por isso que
  não entra selo novo (D2). O derivado é sempre `pt-br` (spec R2), então `lang="pt-BR"` segue correto e nunca
  há card em outro idioma.
- **Contraste nos 3 temas:** nenhuma cor nova. O card usa `--cat-{token}-text` (texto do ano/borda; 5.23–10.21:1
  em Papel, 7.26–12.53:1 em Arquivo, 5.92–10.52:1 em Sépia), `--color-ink`, `--color-ink-muted` e
  `--color-bg-elevated`; o painel usa `--color-ink`, `--color-ink-secondary`, `--color-ink-muted`; o CTA usa
  `--color-ink` sobre `--color-bg` (15.70 / 16.94 / 14.04:1) e hover `--color-accent`/`--color-accent-ink`.
  Borda de controle sempre `--color-border-strong` (≥ 3:1 — SC 1.4.11), nunca `--color-border`. Zero `#fff`.
  A cor **nunca** é a única informação: a trilha é dita por texto (`Marco Teórico`, `Marcos Teóricos`) e
  pela posição acima do eixo; o par sincronizado tem o texto `Par dialético` além da borda tracejada.
- **Movimento:** `useReducedMotion` (`:189`) desliga a entrada do painel (`initial={false}`, duração 0,
  `:962-964`), troca rolagem suave por `auto` (`:285`, `:499`) e desliga a inércia do arraste (`:471`); o CSS
  zera durações e `scroll-behavior` sob `prefers-reduced-motion: reduce` (`global.css:703-718`). O derivado
  percorre o mesmo caminho — nada novo anima.
- **Critérios AA afetados:** `1.3.1` (cor não sozinha), `1.4.1`, `1.4.3` (contraste), `1.4.4` (zoom 200 %),
  `1.4.10` (reflow), `1.4.11` (contraste de UI), `2.1.1` (teclado), `2.1.2` (sem armadilha), `2.4.3` (ordem de
  foco), `2.4.7` (foco visível), `2.4.11` (foco não obscurecido), `2.5.8` (alvo ≥ 24 px), `4.1.2`, `4.1.3`.
  **Validação:** `tests/e2e/timeline.spec.ts:158-170` (axe nos 3 temas) e `:126-156` (mobile 375 px, sem
  overflow) passam a rodar **com** o marco derivado no DOM.

## 6. Responsividade (mobile/desktop, toque ≥44px, reflow 320px/200%)

| Breakpoint | Comportamento com o marco derivado | Alvo de toque |
| :--- | :--- | :--- |
| 320–374 px | lista vertical (`md:hidden`, `:984-1092`); item do derivado idêntico ao explícito; acordeão expande o Explorador inline com `p-4`; `dl` de metadados em 1 coluna (`sm:grid-cols-2` só a partir de 640 px) | toggle do item `min-h-14` = 56 px; CTA `min-h-11` = 44 px |
| 375–639 px | referência do E2E mobile (`:129`); sem overflow horizontal (`:151-154`) | ≥ 44 px |
| 640–767 px | ainda lista vertical; `dl` vira 2 colunas (`sm:grid-cols-2`) | ≥ 44 px |
| 768–1023 px (`md`) | trilho visível (`hidden md:block`, `:615-619`); colunas `minmax(14.5rem, 1fr)`; o derivado de 1871 cai numa coluna que **já existe** (Comuna/russa) ⇒ largura do trilho inalterada; um derivado em ano novo ganha coluna própria e o scroller rola (fade + setas `:630-652`); painel do Explorador ainda empilhado (`lg:grid-cols-[…]` só em ≥ 1024 px) | setas de passo 36 px e de rolagem 40 px (≥ 24 px) |
| ≥ 1024 px (`lg`) | painel em 2 colunas `minmax(0,1fr) / minmax(0,1.15fr)` com divisória; ISOTYPE à direita (`:47`, `:177-183`); cards do trilho `px-3.5 py-2.5` | ponteiro |
| ≥ 1280–1440 px (`xl`/`2xl`) | barra de filtros em linha (`xl:flex-row`, `:511`); container `max-w-[90rem]` (`index.astro:115`); referência do E2E desktop (`:14`) | — |
| Zoom 200 % / reflow | a 1280 px @ 200 % a viewport efetiva é 640 px ⇒ cai na lista vertical (sem rolagem horizontal de página); o scroller do trilho tem `overflow-x-auto` próprio quando aparece (`:664`) | — |

- **Nada muda de layout:** o derivado tem o mesmo formato de dados de exibição do explícito (`ano` curto,
  `shortTitle` de uma linha, `subtitle` curto). O que pode crescer é o **conteúdo**, não a estrutura —
  `titulo_curto`/`conceito_destaque` longos são risco editorial (§7 U4).
- **Explorador ISOTYPE:** as 3 variantes já são responsivas (`sm:p-4`, SVG com `viewBox`) e não recebem
  classe nova; o fallback `sequence` (`timeline.ts:180-209`) usa a mesma variante de explícitos como
  `1848-revolucoes-europeias` — nenhum desenho novo no componente.

## 7. Riscos e decisões abertas (PO)

| # | Risco / decisão | Impacto | Proposta / dono |
| :-: | :--- | :--- | :--- |
| D2 | **Decidida por `@ui-ux`:** sem selo visual (`Obra`/`Automático`); CTA `Ler obra completa` + `ArrowRight` decorativo (§2) | baixo | **Ratificada pelo PO no GATE 1** (20/12/2026); se quiser proveniência visível, exige um campo novo em `TimelineMilestoneItem` (fora da spec) ⇒ nova rodada |
| U1 | `#manifesto-do-partido-comunista` (id de texto deduplicado) não casa com nenhum `milestones[].slug` ⇒ cai no padrão `1867-o-capital-livro-1` sem aviso (`timeline.ts:113-130`) | baixo | **Aceita pelo PO no GATE 1** (20/12/2026): cai no padrão de hash desconhecido; mapa de alias texto→marco explícito segue fora da spec |
| U2 | Sem `timeline_meta.conceito_destaque`, o slot `Conceito:` concatena **todos** os `conceitos_chave` (o piloto tem 4 ⇒ `Comuna de Paris · Estado Operário · Luta de Classes · Revolução`) | baixo | editorial: preencher `conceito_destaque` quando houver > 2 conceitos (§4.5); sem mudança de código — `@ui-ux` + quem edita |
| U3 | Sem `timeline_meta.local_publicacao`, `Publicação:` mostra `String(ano)` ⇒ `1871` redundante com o ano (spec R5) | baixo | **Aceita pelo PO no GATE 1** (20/12/2026): editorial preenche `local_publicacao`; esconder a linha exigiria mudar o mapeamento da spec |
| U4 | `titulo_curto`/`conceito_destaque`/`impacto` só têm `min(2)`; valor longo cresce o card (`items-stretch`, coluna inteira) e o `dd` do painel | médio | **Aceita pelo PO no GATE 1** (20/12/2026): guia editorial de tamanho (§4.5) + revisão de conteúdo; **não** criar `max()` novo no schema nesta feature |
| U5 | A cor do derivado segue `categoria_principal`, não a trilha: `1871 · A Guerra Civil na França` é `historia-movimentos` (verde) na fileira **Marcos Teóricos** | baixo | esperado pela spec R5 e coerente com o filtro de categoria; a trilha é sempre textual (`Marco Teórico`) + posição acima do eixo — `PO ciência` |
| U6 | Piloto **D1** decidido pelo PO no GATE 1: `a-guerra-civil-na-franca` (com `timeline_meta`) + `manifesto-do-partido-comunista` (dedupe); o doc e o E2E usam esses dois textos | médio (afeta os dados do E2E) | **Decidido pelo PO (D1) no GATE 1** (20/12/2026); o desenho não muda com outros textos — só os slugs dos cenários |
| U7 | Estado vazio do filtro (`Nenhum marco nesta categoria.` + `Limpar filtros`) e vazio global (U4) do `site-publico.md` continuam pendentes | baixo | herdado do retro-UX; a feature não cria nem agrava (só soma marcos) — `@dev` quando pegar o pacote do retro-UX |
| U8 | Sem selo, o leitor não distingue curadoria (explícito) de projeção (derivado) | baixo | **deliberado** (D2): a auditoria fica no histórico git do `.mdx` (spec §5 R); o leitor não precisa dessa informação para agir |

> **GATE 1 aprovado (PO, 20/12/2026):** este documento e a spec passam a `aprovado`; D1/D2/U1/U3/U4
> fechadas. Próximo passo: `@dev` codifica a UI (regra v2, `docs/ux/README.md`).
