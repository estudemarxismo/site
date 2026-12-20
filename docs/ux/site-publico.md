---
feature: site-publico
status: draft
issue: "N/A — retro-UX do portal (sem issue única)"
spec: "N/A — retro-UX de superfície já publicada (não há spec v2 para o portal)"
telas:
  - leitura
  - busca-global
  - glossario
  - linha-do-tempo
  - listagens-ssg
  - estados-de-servico
data: 20/12/2026
---

# UX — Site público (leitura · busca · glossário · linha do tempo)

> **Status do documento:** `draft` — retro-UX do **portal público** (`estudemarxismo-site`, Astro + ilhas
> React). Passa a `aprovado` no **GATE 1**. Descreve o comportamento real com `path:linha` e marca o que
> **não existe** como `novo`.

Este documento cobre as quatro superfícies de uso do visitante — **ler**, **buscar**, **consultar o
glossário** e **percorrer a linha do tempo** — e o que acontece quando **não há conteúdo** (o gap apontado
na auditoria: listagens SSG sem estado vazio explícito). O restante do portal (home, trilhas, mapa do
conhecimento, FAQ, páginas institucionais) é referenciado apenas onde compartilha componente ou estado.

## 0. Contexto · Issue · spec · telas afetadas

- **Issue:** não há issue única — é retro-UX de superfície já publicada. O que motivou o documento é a
  **Onda 2** do plano de adequação (item 11) e a auditoria `t_7ada02ef` (gap `P1`: “listagens filtradas do
  site” sem estado vazio; `P2`: `DESIGN_DIRECTION`/`UX-RESEARCH` desatualizados vs. entregue).
- **Spec:** `N/A` — retro-UX. Mudança estrutural futura (ex.: nova busca, novo filtro) nasce em
  `docs/specs/` e este doc é atualizado junto.
- **Design System:** [`docs/design-tokens.json`](../design-tokens.json) (**fonte única**, v2.3.0) ↔
  `src/styles/global.css` (implementação, sync manual) · [`docs/DESIGN_DIRECTION.md`](../DESIGN_DIRECTION.md)
  (direção visual *Atlas Dialético*) · [`docs/UX-RESEARCH-REPORT.md`](../UX-RESEARCH-REPORT.md) (§8 checklist
  de acessibilidade, §3 layout de leitura, §5 componentes de estudo).
- **Política de privacidade:** [`docs/POLITICA_VERSOES_SEGURANCA.md`](../POLITICA_VERSOES_SEGURANCA.md) —
  **zero cookies**, progresso em `localStorage`, zero requisições externas.
- **Persona:** visitante anônimo (não há login). Perfis de uso: **leitor casual**, **estudante em trilha**,
  **pesquisador** (busca + glossário + linha do tempo).

### 0.1 Telas / blocos afetados

| # | Tela / bloco | Rota | Componente | Ref |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Casca + navegação | todas | `BaseLayout` + `SiteHeader` (skip link) + `SiteFooter` | `src/layouts/BaseLayout.astro:47`, `src/components/SiteHeader.astro:20`, `src/components/SiteFooter.astro` |
| 2 | Leitura de obra/estudo | `/estudo/[slug]/` | `ReadingLayout` + ilhas (`FocusModeController`, `AudioReaderPlayer`, `AnnotationLayer`) | `src/layouts/ReadingLayout.astro:521` (layout), `src/pages/estudo/[...slug].astro` |
| 3 | Sumário e progresso de leitura | dentro da leitura | TOC (`aria-keyshortcuts="T"`), barra de progresso, `SectionMinimap` | `ReadingLayout.astro:188-189`, `:320-336` |
| 4 | Busca global | overlay em qualquer rota | `SearchModal` (dialog nativo) + `SearchTrigger` | `src/components/islands/SearchModal.tsx:276`, `SearchTrigger.tsx:5-7` |
| 5 | Glossário | `/glossario/` | índice alfabético + `article` por verbete + backlinks | `src/pages/glossario/index.astro:76-105` |
| 6 | Termo no meio do texto | dentro do MDX | `Termo.astro` (botão `aria-haspopup="dialog"`) | `src/components/Termo.astro:28-42` |
| 7 | Linha do tempo | `/linha-do-tempo/` | `DialecticalTimeline` + índice completo | `src/pages/linha-do-tempo/index.astro:149`, `src/components/islands/DialecticalTimeline.tsx` |
| 8 | Listagens do acervo | `/textos/`, `/analises/`, `/trilhas/`, `/glossario/` | páginas SSG (Astro) | `src/pages/textos/index.astro`, `analises/index.astro`, `trilhas/index.astro` |
| 9 | Estados de serviço | `/404`, `/offline`, `/manutencao` | páginas estáticas | `src/pages/404.astro`, `offline.astro`, `manutencao.astro` |

### 0.2 Arquitetura de estados (importante para a matriz da §3)

O portal é **SSG**: as páginas são geradas no build — **não existe “loading de página”**. Carregamento só
aparece nas **ilhas hidratadas** (busca, grafos, áudio, player de trilha) e nos casos de **índice sob
demanda** (`Pagefind`). Consequência para UX:

- **Empty de listagem** é uma condição de *build* (`coleção vazia`) — precisa de texto explícito no template,
  senão a página sai **sem conteúdo e sem explicação**.
- **Error de listagem** praticamente não existe no cliente; o análogo é **build falhou** (não publica) e
  **índice de busca indisponível** (tratado na ilha).
- **Success** de leitura não tem feedback: o sucesso é o conteúdo aparecer com LCP < 2 s
  (`tests/e2e/privacy-and-wcag-audit.spec.ts:138`).

## 1. Fluxo do usuário

### 1.1 Caminho principal — ler

```mermaid
flowchart TD
    A["Entrada: home ou link direto"] --> B["SiteHeader: skip link 'Pular para o conteúdo'"]
    B --> C["/textos/ · /analises/ · /trilhas/ · /glossario/"]
    C --> D["Página de leitura /estudo/slug/"]
    D --> E["Breadcrumbs + título + metadados (autor, categoria, tempo de leitura)"]
    E --> F{"Como navegar?"}
    F -- "sumário (tecla T)" --> G["Salta para a seção"]
    F -- "rolagem" --> H["Barra de progresso de leitura"]
    F -- "modo foco (tecla F)" --> I["Recolhe menus; Esc sai"]
    F -- "termo do glossário" --> J["Balão com definição + 'Ver verbete'"]
    F -- "nota / referência" --> K["NotaRef / NotaItem inline"]
    G --> L["Fim do texto: créditos, fonte e licença"]
    L --> M["Conceitos-chave + backlinks + trilhas relacionadas"]
    M --> N["Continua estudando / BackToTop / próximo capítulo"]
```

- **Caminho feliz:** chegar por busca ou catálogo → ler com sumário e progresso → sair por “conceitos
  relacionados” (o grafo é o mecanismo de descoberta, não um menu).
- **Leitura como estado, não como ação:** tema (Papel/Arquivo/Sépia), tamanho de fonte, entrelinha, modo
  foco e “lanterna” são **preferências persistentes** (`localStorage`) — nenhuma exige confirmação.

### 1.2 Caminho principal — buscar

```mermaid
flowchart TD
    A["⌘K / Ctrl+K ou botão 'Buscar'"] --> B["<dialog> abre (showModal) com foco no campo"]
    B --> C["Digita o termo e/ou escolhe filtros (tipo, categoria, ano, tempo de leitura)"]
    C --> D{"Índice pronto?"}
    D -- "não" --> E["status: 'Carregando índice de busca…' (aria-live)"]
    E --> D
    D -- "sim" --> F["Busca no Pagefind (ou fallback JSON em dev)"]
    F --> G{"Resultados?"}
    G -- "sim" --> H["Lista com trecho destacado (<mark>) + metadados"]
    G -- "não" --> I["'Nenhum trecho correspondeu à combinação atual.' + dica de limpar filtros"]
    H --> J["↑ ↓ navegam · Enter abre · Esc fecha"]
    I --> K["Limpar filtros / outro termo"]
```

- **Atalhos:** `Ctrl/⌘+K` abre de qualquer página (`SearchTrigger.tsx:5-7`); `↑`/`↓` navegam,
  `Enter` abre, `Esc` fecha (o `<dialog>` nativo devolve o foco ao gatilho).
- **Filtros no mobile:** botão “Filtros (n)” expande o painel (`SearchModal.tsx:294-298`).

### 1.3 Caminhos de erro e de exceção (cada um com saída)

```mermaid
flowchart LR
    A["Busca"] --> B{"Índice"}
    B -- "falha ao carregar" --> C["'Não foi possível carregar o índice de busca agora.' + tentar de novo/limpar"]
    B -- "erro na consulta" --> D["'Erro ao executar a busca. Tente novamente.'"]
    E["Áudio gravado"] --> F{"arquivo responde?"}
    F -- "não" --> G["'A narração gravada não pôde ser carregada (arquivo ausente ou sem conexão).' + usar voz do navegador"]
    H["Rota inexistente"] --> I["/404 com navegação de volta"]
    J["Sem rede (PWA)"] --> K["/offline com o que está em cache"]
    L["Portal em manutenção"] --> M["/manutencao (redirect de todas as rotas — CMS #30)"]
    N["Listagem sem conteúdo"] --> O["Empty state explícito + CTA para o catálogo (novo)"]
```

- **Busca:** o erro **não** fecha o modal nem limpa o termo; a saída é tentar de novo ou limpar filtros.
- **Áudio:** falha é **não-fatal** — a leitura continua; o player oferece a voz do navegador como alternativa.
- **Serviço:** `/offline`, `/404` e `/manutencao` são páginas reais (não telas de erro genéricas) e mantêm
  a navegação principal.

## 2. Componentes e Design System

Regra: **reusar antes de criar**. O portal tem 30+ componentes Astro e ~25 ilhas — o novo é exceção.

| Elemento | Componente reutilizado | Tokens (v2.3.0) | Observação |
| :--- | :--- | :--- | :--- |
| Casca, skip link, landmarks | `BaseLayout` + `SiteHeader` | `--color-bg`, `--color-ink` | `<html lang>` + `<main id="conteudo">`; skip link em `SiteHeader.astro:20` |
| Migalhas | `Breadcrumbs` | `--color-ink-muted`, `--color-accent` | em todas as listagens e na leitura |
| Subnavegação de catálogo | `CatalogSubnav` | `--color-border-strong` | `/glossario/`, `/textos/`, `/analises/` |
| Cartão de item de listagem | grade `gap-px` + `bg-[--color-border-strong]` (borda por “pixel”) | `--color-bg-elevated`, `--color-accent` no hover | `src/pages/textos/index.astro:49-74` — **não** criar card novo |
| Título/eyebrow de seção | `font-mono` uppercase + `font-display` | `--color-accent`, `--color-ink` | padrão de todas as listagens |
| Leitura | `ReadingLayout` | `--font-serif`, `--color-bg`, largura de medida | `UX-RESEARCH` §3.1 (medida de 60–75 ch) |
| Sumário | TOC do `ReadingLayout` | `--color-ink-secondary` | `aria-keyshortcuts="T"` (`:188`) |
| Progresso | barra de leitura | `--color-accent` | `ReadingLayout.astro:320-336` |
| Termo do glossário | `Termo.astro` | `--color-accent` no sublinhado | `aria-haspopup="dialog"` + `aria-expanded` (`:28-40`) |
| Notas e referências | `NotaRef` / `NotaItem` | `--color-ink-muted` | MDX |
| Busca | `SearchModal` + `SearchTrigger` | `--color-bg-elevated`, `--shadow-modal` | `<dialog>` nativo = focus trap e `Esc` de graça (`:72-73`) |
| Linha do tempo | `DialecticalTimeline` (+ `ChronoRuler`, `TimelineIsotypeExplorer`) | `--color-accent`, `--color-border-strong` | filtros com `aria-pressed` (`:529-556`) |
| Grafo | `GlobalKnowledgeGraph` / `LocalKnowledgeGraph` | `--color-ink-muted` (arestas) | ilha pesada — `client:load` |
| Áudio | `AudioReaderPlayer` | `--color-accent` | modos “gravado”/“voz do navegador” (`:453-471`) |
| Controles de leitura | `FocusModeController` | `--color-bg-elevated` | `aria-pressed` por controle (`:266`, `:368`, `:392`) |
| Tema | `ThemeToggle` | 3 temas | persistido; nunca “flash” (ver `html.sepia` + comment em `global.css:143-146`) |
| Voltar ao topo | `BackToTop` | — | aparece após rolagem |
| **Estado vazio de listagem (novo)** | `EmptyCatalogState.astro` — `src/components/feedback/` | `--color-ink-secondary`, `--color-bg-subtle`, `--color-border-strong` (borda tracejada como no empty da busca, `SearchModal.tsx:637-646`) | **novo**: 5 listagens precisam do mesmo bloco; hoje **nenhuma** tem |
| **Aviso de "coleção vazia" no build (novo)** | `src/lib/content-guards.ts` (helper puro) | — | **novo**: garante que o empty state também exista quando a coleção vem vazia do CMS (evita página em branco e o range falso da timeline, U4) |

- **Componente novo:** `EmptyCatalogState` (visual) e o helper de guarda. Nada mais — **não** criar
  “card”, “botão” ou “badge” novos: as listagens já compartilham o padrão de grade.
- **Tokens:** só `--color-*`, `--font-*`, `--duration-*` do `global.css` (v2.3.0). **Proibido** hex solto no
  markup novo (há teste que barra `#fff`: `tests/unit/design-tokens.test.ts:14`). O `design-tokens.json` é a
  fonte documental; o CSS é a implementação — **sync manual** (risco U2).

## 3. Matriz de estados (tela/bloco × Loading · Empty · Error · Success)

| Tela / bloco | Loading | Empty | Error | Success |
| :--- | :--- | :--- | :--- | :--- |
| **Leitura** (`/estudo/[slug]/`) | `N/A` — HTML estático (SSG); ilhas mostram o próprio carregamento | `N/A` — página só existe se houver conteúdo (rota gerada por `getStaticPaths`) | `N/A` no cliente; build falho **não publica** | conteúdo + metadados + progresso; **LCP < 2 s** é o critério de sucesso do produto |
| **Sumário / progresso** | `N/A` — renderizado no HTML | corpo sem `h2/h3` → TOC oculta (já acontece: TOC só existe se houver seções) | `N/A` | seção ativa destacada + “tecla T” funcional |
| **Busca global — índice** | `Carregando índice de busca…` (`aria-live="polite"`, `SearchModal.tsx:260-261`, `:490`) | `N/A` — o índice é sempre carregado ao abrir | `Não foi possível carregar o índice de busca agora.` (`:173`) — **manter o modal aberto** | índice pronto, campo habilitado (sem anúncio extra) |
| **Busca global — consulta** | `Buscando no acervo…` (`:262`) | `Digite um termo ou selecione um filtro para pesquisar no acervo.` (`:269`) e **sem resultados**: `Nenhum trecho correspondeu à combinação atual.` + `Experimente outro termo ou limpe um dos filtros acima.` (`:639-646`) | `Erro ao executar a busca. Tente novamente.` (`:215`) | `{n} resultados encontrados.` no status (`aria-live`) + trecho com `<mark>` |
| **Glossário — índice/lista** | `N/A` — SSG | **novo** — coleção vazia: `Nenhum verbete publicado ainda.` + `O glossário é alimentado pelo CMS — volte em breve ou explore o acervo de textos.` + CTA `Ver textos clássicos` | `N/A` no cliente | letras do índice + verbetes com definição, relacionados e backlinks |
| **Glossário — letra do índice alfabético** | `N/A` | **corrigir** — hoje `firstEntry?.id ?? ''` (`glossario/index.astro:82`) gera `href="#"` quando a letra não tem verbete (hoje não ocorre porque as letras derivam dos verbetes; se o empty acima acontecer, todas quebram) | `N/A` | salto para o primeiro verbete da letra |
| **Termo no texto (balão)** | `N/A` — conteúdo embutido no botão (`data-glossary-*`) | **novo** — termo sem definição resolvida: balão mostra `Sem definição disponível para este termo.` (hoje `resolvedDef` pode ser string vazia) | `N/A` | balão com título, categoria, definição + `Ver verbete →` |
| **Linha do tempo — timeline** | `N/A` na página; ilha hidrata com `client:load` | **novo** — zero marcos: substituir o *range* falso (`linha-do-tempo/index.astro:100-101` assume 1845–1961) por `Nenhum marco histórico publicado ainda.` + CTA `Explorar o acervo` (U4) | `N/A` no cliente | filtros por categoria + navegação por marco (`aria-live` no contador, `DialecticalTimeline.tsx:563`) |
| **Linha do tempo — filtro por categoria** | `N/A` | **novo** — categoria sem marcos: `Nenhum marco nesta categoria.` + `Limpar filtros` (hoje a lista fica vazia sem explicação) | `N/A` | contagem filtrada + `aria-pressed` na categoria ativa |
| **Listagens SSG** (`/textos/`, `/analises/`, `/trilhas/`, `/glossario/`) | `N/A` — SSG | **novo** — `EmptyCatalogState` por listagem (texto específico em §4) | `N/A` no cliente | grade completa + contador no eyebrow (`{n} obras`, `{n} verbetes`) |
| **Áudio (narração)** | botão “carregando” até `loadeddata` (`AudioReaderPlayer.tsx:511-513`) | **novo** — obra sem áudio gravado: esconder o modo “gravado” e abrir em “voz do navegador” (hoje o modo existe e pode falhar) | `A narração gravada não pôde ser carregada (arquivo ausente ou sem conexão). Você pode…` (`:541-547`) | reprodução + controles de velocidade |
| **Grafo (mapa do conhecimento)** | boundary da ilha (canvas/worker) | **novo** — grafo sem nós: `O grafo ainda não tem conexões publicadas.` | erro de render → mensagem + `Recarregar` | nós/arestas navegáveis por teclado |
| **404 · offline · manutenção** | `N/A` | `N/A` | são elas mesmas o estado de exceção | `N/A` — cada uma oferece volta à home/conteúdo |

## 4. Microcopy (textos finais em pt-BR)

### 4.1 Textos existentes que **permanecem**

| Elemento | Texto |
| :--- | :--- |
| Skip link | `Pular para o conteúdo` |
| Busca — título do modal | `Busca Global no Acervo` |
| Busca — status | `Carregando índice de busca…` · `Buscando no acervo…` · `Nenhum resultado encontrado para os critérios atuais.` · `{n} resultado(s) encontrado(s).` · `Digite um termo ou selecione um filtro para pesquisar no acervo.` |
| Busca — erro | `Não foi possível carregar o índice de busca agora.` · `Erro ao executar a busca. Tente novamente.` |
| Busca — vazio | `Nenhum trecho correspondeu à combinação atual.` + `Experimente outro termo ou limpe um dos filtros acima.` |
| Busca — fechar | `Fechar busca (Esc)` |
| Glossário — eyebrow | `Vocabulário Conceitual · {n} verbetes` |
| Glossário — subtítulo | `Cada verbete reúne definição direta, desenvolvimento conceitual e a lista automática de textos, trilhas e marcos históricos conectados a ele.` |
| Glossário — nav | `Índice alfabético do glossário` |
| Termo | `Ver significado` (tooltip) · `Ver significado de {termo}` (sr-only) |
| Linha do tempo — índice | `Índice completo de marcos ({n})` |
| Áudio — erro | `A narração gravada não pôde ser carregada (arquivo ausente ou sem conexão). Você pode…` |
| Modo foco | `Modo Foco: recolhe menus para leitura imersiva (tecla F)` · `Sair do Modo Foco (tecla F ou Esc)` |
| Sumário | `Abrir ou fechar o sumário das seções (tecla T)` |

### 4.2 Textos **novos** (a implementar exatamente assim)

| Elemento | Texto | Observação |
| :--- | :--- | :--- |
| Empty — textos | Título `Nenhum texto publicado ainda.` · corpo `O acervo de textos clássicos é publicado pelo CMS. Enquanto isso, explore as análises e o glossário.` · CTA `Ver análises` | `EmptyCatalogState`, `role="status"` |
| Empty — análises | Título `Nenhuma análise publicada ainda.` · corpo `Guias, dossiês e perfis biográficos aparecem aqui assim que forem publicados.` · CTA `Explorar o glossário` | idem |
| Empty — trilhas | Título `Nenhuma trilha disponível ainda.` · corpo `As trilhas guiam o estudo por perfil. Volte em breve ou comece pelos textos clássicos.` · CTA `Ver textos clássicos` | idem |
| Empty — glossário | Título `Nenhum verbete publicado ainda.` · corpo `O glossário é alimentado pelo CMS — volte em breve ou explore o acervo de textos.` · CTA `Ver textos clássicos` | idem |
| Empty — linha do tempo | Título `Nenhum marco histórico publicado ainda.` · corpo `A linha do tempo é montada a partir dos marcos do acervo.` · CTA `Explorar o acervo` | substitui o range falso |
| Empty — filtro da timeline | `Nenhum marco nesta categoria.` + `Limpar filtros` | inline na timeline |
| Empty — grafo | `O grafo ainda não tem conexões publicadas.` | na ilha |
| Empty — termo sem definição | `Sem definição disponível para este termo.` | no balão |
| Áudio — sem gravação | `Esta obra não tem narração gravada. Ouça com a voz do navegador.` | no player |
| 404 | manter e conferir: `Página não encontrada` + `Voltar para a home` | `src/pages/404.astro` |
| Erro de ilha (genérico) | `Não foi possível carregar este recurso.` + `Recarregar` | grafos e players |
| CTA do `EmptyCatalogState` | `Ver textos clássicos` · `Ver análises` · `Explorar o glossário` · `Explorar o acervo` | verbos de ação, nunca “Clique aqui” |

## 5. Acessibilidade — WCAG 2.2 AA (nos **3 temas**)

- **Temas:** Papel (`:root`), Arquivo (`.dark`), Sépia (`.sepia`) — `global.css:16`, `:88`, `:149`. Todo
  critério abaixo vale nos três; o e2e roda axe com `wcag2a, wcag2aa, wcag21a, wcag21aa, **wcag22aa**` em
  cada tema (`tests/e2e/privacy-and-wcag-audit.spec.ts:20`, `:61`).
- **Foco:** `--color-focus` é o mesmo vermelho do acento em Papel/Arquivo e `#a81831` no Sépia. Foco visível
  em **todo** elemento interativo, incluindo os do canvas/SVG do grafo e os controles do player.
  Ordem de foco = ordem visual; skip link é o **primeiro** elemento focável (`SiteHeader.astro:20`).
- **Teclado:** `Ctrl/⌘+K` busca (`SearchTrigger.tsx:5-7`) · `T` sumário (`ReadingLayout.astro:188`) ·
  `F` modo foco, `Esc` sai (`FocusModeController.tsx:392-397`) · `L` (lanterna/contraste de leitura,
  `:421-422`) · na busca: `↑`/`↓`/`Enter`/`Esc`. Nenhum atalho intercepta digitação em campo de texto.
- **`<dialog>` da busca:** `showModal()` dá foco preso e `Esc` nativo; `closedby="any"`
  (`SearchModal.tsx:277`) permite fechar por clique fora; ao fechar, o foco **volta ao gatilho**.
  Status em `aria-live="polite"` (`:490`) — o contador de resultados é anunciado, o `<mark>` não.
- **Glossário e notas:** `Termo.astro` usa `aria-haspopup="dialog"` + `aria-expanded` + `sr-only`
  “Ver significado de {termo}” (`:28-40`); o balão precisa fechar com `Esc` e devolver o foco.
- **Timeline:** filtros são botões com `aria-pressed` (`DialecticalTimeline.tsx:529-556`); navegação por
  marco com `aria-label="Marco anterior"` / `"Próximo marco"` (`:585`, `:602`); o contador é
  `aria-live="polite"` (`:563`); as setas de rolagem horizontal têm rótulo (`:634`, `:645`).
  **Regra:** a timeline **não** pode ser a única forma de acesso ao conteúdo — o índice completo em lista
  (`linha-do-tempo/index.astro:155-159`) é a alternativa textual. Manter.
- **Diff/estado não se aplicam** neste portal; **cores de categoria** (6) são sempre acompanhadas do rótulo
  textual (nunca cor sozinha).
- **Contraste:** pares medidos no `design-tokens.json` e no teste
  `tests/unit/design-tokens-contrast.test.ts`; `--color-ink` e `--color-ink-secondary` passam AA/AAA nos 3
  temas; `--color-border-strong` é o mínimo para delimitar controle (≥ 3:1 — SC 1.4.11). **Proibido** usar
  `--color-border` para borda de controle (é decorativo).
- **Movimento:** durações `--duration-micro/ui/accordion/spatial` (`global.css:63-66`); toda animação
  respeita `prefers-reduced-motion` (contrato do DS do site — validado no e2e de teclado/movimento).
- **Alvos de toque:** ≥ 44 px nos controles da barra de leitura mobile
  (`FocusModeController.tsx:225-280`) e nos botões da timeline; no desktop pode ser menor.
- **Reflow:** 375 px e zoom 200 % sem rolagem horizontal — teste real
  (`tests/e2e/privacy-and-wcag-audit.spec.ts:116-119`).
- **Privacidade como a11y:** zero cookies, zero requisições externas, zero iframes automáticos
  (`:29`) — quem usa leitor de tela não é surpreendido por conteúdo de terceiros.
- **Critérios AA afetados:** `1.4.1`, `1.4.3`, `1.4.11`, `1.4.4` (zoom), `1.4.10` (reflow), `2.1.1`,
  `2.1.2` (sem armadilha de foco), `2.2.2` (nada pisca), `2.4.1` (skip link), `2.4.3`, `2.4.7`,
  `3.2.1` (foco não muda contexto), `4.1.2`, `4.1.3`. **WCAG 2.2:** `2.4.11` (foco não obscurecido por
  barras fixas), `2.5.8` (alvo ≥ 24 px), `3.2.6` (ajuda consistente — mesma posição do “Buscar” e do
  “Acessibilidade” em todas as páginas).

## 6. Responsividade

| Breakpoint | Comportamento | Alvo de toque |
| :--- | :--- | :--- |
| 320–374 px | listagens em 1 coluna; grade de borda “pixel” mantém 1 px; TOC vira painel sobreposto; barra rápida de leitura no rodapé | ≥ 44 px |
| 375–639 px | referência dos testes e2e (375×812); players e timeline em largura total | ≥ 44 px |
| 640–1023 px | listagens em 2 colunas (`md:grid-cols-2`); sumário volta à coluna lateral quando couber | ≥ 44 px |
| ≥ 1024 px (`lg`) | 2 colunas de grade; medida de leitura 60–75 ch; sumário sticky | ponteiro |
| ≥ 1440 px | `max-w-[90rem]` (listagens) — conteúdo centrado, sem linhas longas | — |
| Zoom 200 % / reflow | sem rolagem horizontal (teste em 640 px); tabelas de metadados quebram em cartões | — |

- **Leitura é o caso crítico:** a coluna de texto **não** cresce com a viewport (medida fixa em `ch`), e o
  sumário nunca cobre o texto (empurra ou sobrepõe com fundo opaco + `Esc`).
- **Busca:** o modal é `w-[min(46rem,calc(100vw-1.25rem))]` (`SearchModal.tsx:280`) — em 320 px sobra
  1,25 rem de margem e os filtros viram *bottom sheet*.

## 7. Riscos e decisões abertas (PO)

| # | Risco / decisão | Impacto | Proposta / dono |
| :-: | :--- | :--- | :--- |
| U1 | **Listagens SSG sem empty state** (gap `P1` da auditoria): coleção vazia gera página em branco | **alto** — visitante acha o portal quebrado | `EmptyCatalogState` + helper de guarda (§2/§3); `@dev`, textos deste doc |
| U2 | `design-tokens.json` (documento) × `global.css` (implementação) com **sync manual** | **médio** — token documentado que o CSS não tem (ou vice-versa) | gerar o CSS do JSON (script) ou teste que compare os dois; `@dev`/`@ui-ux` |
| U3 | `DESIGN_DIRECTION.md`/`UX-RESEARCH-REPORT.md` são **pré-código** e divergem do entregue (`P2`) | **médio** — referência errada para quem chega | marcar como “histórico/pesquisa” no topo e apontar para este doc + tokens; `@documentador` |
| U4 | Timeline assume ano 1845–1961 quando não há marcos (`linha-do-tempo/index.astro:100-101`) | **médio** — estado falso (eixo vazio com datas inventadas) | empty state + range neutro; `@dev` |
| U5 | Letra do índice do glossário com `href="#"` quando não há verbete (`glossario/index.astro:82`) | **baixo** — link quebrado em borda | filtrar letras sem entrada (guarda na base, não no template); `@dev` |
| U6 | Índice de busca **só existe no build** (Pagefind); em `astro dev` usa fallback JSON | **baixo** — dev/prod com comportamento diferente | documentar no README de dev; declarar `data-search-engine` (já existe, `SearchModal.tsx:278`); `@dev` |
| U7 | Empty state de busca **já** existe, mas o de listagem não: divergência de padrão | **médio** — duas linguagens de vazio | unificar o visual (borda tracejada + 2 linhas + CTA) nos dois; `@dev` |
| U8 | Termo com definição vazia renderiza botão de balão sem conteúdo (`Termo.astro:22-26`) | **baixo** — balão vazio | fallback de texto (§4.2) ou não renderizar o gatilho; `@dev` |
| U9 | Grafo como principal via de descoberta pode excluir leitor de tela | **médio** — descoberta inacessível | garantir alternativa em lista em toda página que usa grafo (home, mapa, timeline já têm); auditar “Estudo Continuar”; `@ui-ux` + `@dev` |
