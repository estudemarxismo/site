# Handoff — Fase 1.5: Design UI em FigCraft (Pré-Código)

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 1.5 — Design UI em Figma / FigCraft (Pré-Código)` (Milestone `#6` — **CLOSED**)
- **Data do Design Sign-Off:** 12/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Artefato principal:** [`design/estudemarxismo-atlas-dialetico.figcraft`](../../design/estudemarxismo-atlas-dialetico.figcraft)
- **Tokens canônicos:** [`Docs/design-tokens.json`](../design-tokens.json) (`v2.2.1`) e [`Docs/DESIGN_DIRECTION.md`](../DESIGN_DIRECTION.md)
- **Issues concluídas:** `#25` (Done), `#26` (Done), `#27` (Done)
- **Commits de referência:** `cdbb1e5`, `740d2dd`, `ac90135`, `4f9d700`, `5277758`, `9692768`

> **Regra de Governança de Handoffs:** Ao encerrar toda fase do projeto, um documento de Handoff deve ser criado em `Docs/handoffs/` contendo entregáveis, decisões, **lições aprendidas** e **próximos passos**. Ao iniciar qualquer nova fase, o documento de Handoff da fase anterior deve ser lido obrigatoriamente antes de qualquer implementação.

---

## 1. Inventário de Entregáveis Aprovados

O arquivo [`design/estudemarxismo-atlas-dialetico.figcraft`](../../design/estudemarxismo-atlas-dialetico.figcraft) contém **5 páginas completas**:

1. **`00 — Capa & Índice`:** capa editorial, barra das 6 categorias e índice de entregáveis.
2. **`01 — Design Tokens & Variáveis` (`#25`):**
   - **54 Variáveis nativas** em 3 coleções: `Theme` (22 variáveis com 3 modes reais: `Papel`, `Arquivo`, `Sépia`), `Categories` (12 variáveis das 6 categorias editoriais) e `Layout & Scale` (20 variáveis numéricas de espaçamento, raios e medidas).
   - **7 Text Styles oficiais** (`Display/Hero`, `Heading/H1`–`H3`, `Body/Reading`, `UI/Body-SM`, `Mono/Overline`) e diagrama de anatomia do Grid Editorial Suíço (`1440px`).
3. **`02 — Componentes & ISOTYPE` (`#25`):**
   - **18 componentes reutilizáveis** (`Button/Primary`, `Button/Secondary`, `Control/ThemeToggle`, `Control/SearchTrigger ⌘K`, badges de progresso local, `Badge/CiteABNT`, `Badge/LicenseMIA`, `Card/ReadingItem`, `Popover/Glossary`, `Reading/ChronoRuler`, `Card/VideoFacade` privacy-first).
   - **6 símbolos vetoriais ISOTYPE** (inspirados em Otto Neurath): `Trabalho Social`, `Acumulação / Valor`, `Tensão Dialética`, `Processo Histórico`, `Crítica da Ideologia`, `Questão Colonial`.
4. **`03 — Desktop (1440px)` (`#26` — 8 pranchas):**
   - `01` Home (Acordeão Espacial de 6 pranchas + Mini-Grafo + 4 Trilhas)
   - `02` Página de Leitura Longa (`Modo Papel #faf6ef`, prosa `680px` `Source Serif 4 20px/33px`, Régua Cronológica, ISOTYPE `D — M — D'`, Glossário, VideoCard, Minimapa, Créditos MIA)
   - `03` Modo Foco "Lanterna de Leitura" (`Modo Sépia #fbf5e6`, parágrafo ativo destacado, adjacentes `opacity: 0.32`)
   - `04` Trilhas de Estudo (`/trilhas/`, 4 perfis, Diagnóstico de 3 perguntas, Mini-Quiz de reflexão, controles LGPD/GDPR)
   - `05` Mapa do Conhecimento (`/mapa-do-conhecimento/`, grafo color-coded + toggle `Modo Lista Acessível` + `Conceito Aleatório` + inspector lateral)
   - `06` Linha do Tempo Dialética (2 trilhas sincronizadas Teoria × História) + Explorador ISOTYPE (Jornada de Trabalho 8h) + Modal de Busca Pagefind `⌘K`
   - `07` Institucionais `/sobre/` e `/apoie/`
   - `08` Institucionais `/privacidade/` (Painel de Transparência `localStorage` + Export/Import/Clear) e `/estudantes/faq/`
5. **`04 — Mobile & Tablet (375px / 768px)` (`#27` — 6 telas + Card de Handoff):**
   - `M01`–`M04` (`375×812`): 6 barras horizontais (`52px` touch target), leitura `19px/31px` com ISOTYPE em fluxo normal (zero sobreposição), Bottom Sheet de Glossário em Sépia, Trilhas + Lista Acessível A11y.
   - `T01`–`T02` (`768×1024`): Home + Trilhas `2×2` e Leitura com medida `608px` (`38rem`).

---

## 2. Decisões Consolidadas de Design (Obrigatórias no Código)

- **Zero branco puro (`#ffffff`):** Eliminado 100% dos tokens (`v2.2.1`) para conforto ocular em sessões de 30 min–2h+. Tema `Papel` usa `bg #faf6ef`, `bgElevated #fdfbf7`, `bgSubtle #f2ebe0`; textos claros sobre preenchimentos usam `#faf6ef`. Todos os contrastes foram recalculados e aprovados em **WCAG 2.2 AA/AAA** (`16.30:1 AAA` no texto principal).
- **Rótulo de navegação principal:** Usar **`Início`** (e não *"Atlas"*) no menu principal e nos breadcrumbs por clareza didática; *"Atlas Dialético"* permanece como nome interno do conceito visual.
- **Comportamento do Grafo de Conhecimento na implementação (Fase 2/3):** O desenho no FigCraft é referência estrutural; no site real o grafo deve usar física orgânica (*force-directed*) com arestas curvas/diagonais, movimento sutil de flutuação (*ambient drift*) que pausa em hover/foco e desliga totalmente sob `prefers-reduced-motion: reduce`, além do **Modo Lista Acessível (A11y)** em 1 clique.
- **Privacidade & Licença:** Zero login/contas, zero cookies de rastreamento, fontes 100% self-hosted (`woff2`), vídeos `youtube-nocookie.com` click-to-load, progresso em `localStorage`/`IndexedDB` com export/import JSON e limpeza em 1 clique, conteúdo sob `CC BY-SA 4.0` compatível com MIA (`marxists.org`).

---

## 3. Lições Aprendidas na Fase 1.5

1. **Certificados TLS locais no Windows (`UnknownIssuer` / `SEC_E_UNTRUSTED_ROOT`):**
   - Tanto `curl.exe` (`schannel`) quanto o downloader interno do FigCraft falharam por certificado raiz local.
   - **Solução comprovada:** usar OpenSSL (`git config http.sslBackend openssl`, Node 26 `fetch` ou Python OpenSSL) para downloads e pushes; para fontes no FigCraft, instalar os `.ttf` oficiais OFL diretamente em `%LOCALAPPDATA%\Microsoft\Windows\Fonts`.
2. **Inspeção visual por screenshot evita bugs sutis de tipografia:**
   - Capturar PNG das pranchas detectou rapidamente dois defeitos reais (desalinhamento de rótulos de anos na `ChronoRuler` e quebra de linha do H1 sobrepondo o lead na Tela `07`), permitindo correção imediata antes do commit.
3. **Sincronização de Status no GitHub (Issue nativa + Kanban Project `#3`):**
   - O repositório utiliza tanto o campo nativo `status` da Issue (`setIssueStatus` via GraphQL) quanto o Project `#3` (`Estude Marxismo — Atlas Dialético` — `Board por Status` e `Tabela por Fase`). Manter ambos sincronizados em tempo real (`In Progress` → `In Review` → `Done`) garante visibilidade fiel no Kanban.
4. **Validação matemática de contraste ao alterar paleta:**
   - Sempre que qualquer token de cor for ajustado, rodar cálculo automático de luminância WCAG 2.2 antes de commitar (`design-tokens.json`).

---

## 4. Próximos Passos (Entrada da Fase 1 — Fundação Técnica)

Com o **Design Sign-Off da Fase 1.5 concluído**, o próximo ciclo é a **Fase 1 — Fundação Técnica & Design System** (Milestone `#2`), executando em ordem:

1. **Issue `#1` (`[Infra 1]` — Scaffold Astro + Tailwind + React + Motion + Testes + Husky):**
   - Auditar via `npm view <pkg> time` as versões exatas respeitando a política de estabilidade/LTS e cooldowns (`7d` minor/patch, `90d` major) de [`Docs/POLITICA_VERSOES_SEGURANCA.md`](../POLITICA_VERSOES_SEGURANCA.md).
   - Configurar `.npmrc` (`save-exact=true`), `.node-version` (`26`), `package.json`, `astro.config.mjs`, `tsconfig.json` (TS `6.0.3`), ESLint `10.x` + `eslint-plugin-astro` + `eslint-plugin-jsx-a11y`, Vitest `5.1.2` + Testing Library + Playwright `1.65.2` + `@axe-core/playwright`, e Husky `9.1.7` (`pre-commit` rodando `lint`, `astro check` e `npm test`).
2. **Issue `#2` (`[Design System]` — Fontes OFL self-hosted + `global.css` + `prose.css` + No-FOUC):**
   - Incorporar `woff2` das 4 famílias em `public/fonts/`, tokens `v2.2.1` (zero `#ffffff`) com `@custom-variant dark` e `sepia`, e script inline anti-FOUC com testes unitários.
3. **Issue `#3` (`[CI/CD]` — Cloudflare Workers Static Assets + GitHub Actions + Dependabot):**
   - Configurar `wrangler.jsonc` (`assets: { directory: "./dist" }`), `public/_headers` (CSP, HSTS, X-Frame-Options), `.github/workflows/ci.yml` (actions pinadas por SHA) e `.github/dependabot.yml` com cooldowns.
4. Ao encerrar a **Fase 1**, gerar `Docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md` antes de iniciar a **Fase 2** (`#4`–`#9`).
