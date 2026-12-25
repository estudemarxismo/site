# Política de Versões Estáveis, LTS e Segurança — estudemarxismo.com.br

**Status:** Definição oficial do projeto  
**Data de referência da auditoria:** 12/12/2026  
**Escopo:** Toda a stack de runtime, build, UI, dependências npm, CI/CD e hospedagem do `estudemarxismo.com.br`.

---

## 1. Princípios

1. **Segurança em primeiro lugar:** utilizar exclusivamente versões **estáveis** ou **LTS** (Long-Term Support) com suporte ativo de correções de segurança.
2. **Compatibilidade acima de novidade:** se uma versão recém-lançada quebrar compatibilidade com ferramentas essenciais, plugins ou `peerDependencies` do ecossistema, adotar a linha estável anterior até que todo o ecossistema esteja maduro e compatível.
3. **Proibições explícitas:**
   - É **proibido** instalar pacotes com tags `alpha`, `beta`, `rc`, `canary`, `next`, `insiders`, `experimental` ou sufixos de pré-lançamento.
   - É **proibido** habilitar flags `experimental` no `astro.config.*`.
   - É **proibido** utilizar o CLI `cf` (atualmente em beta) — utilizar o **Wrangler 4.x** estável quando necessário.

---

## 2. Regras de Adoção e Cooldown

| Tipo de atualização | Regra obrigatória |
|---|---|
| **Novo Major (`X.0.0`)** | Só pode ser adotado após **≥ 90 dias** do lançamento de `X.0.0`, com **≥ 1 patch** publicado (`X.0.1+` ou `X.1.0+`), e somente quando todas as integrações e plugins críticos declararem suporte explícito em `peerDependencies`. |
| **Minor / Patch** | Cooldown mínimo de **≥ 7 dias** desde a data de publicação no registro npm (`npm view <pkg> time`). |
| **Exceção de Segurança (CVE)** | Patch que corrija vulnerabilidade (CVE) que afete diretamente o projeto pode furar o cooldown após confirmação do release oficial e revisão do changelog. |
| **Pacotes `0.x`** | Permitidos **apenas** quando forem a linha estável oficial de projeto maduro (ex.: `@floating-ui/react`, `@tailwindcss/typography`), sempre com **pin exato**. |
| **Conjuntos acoplados** | `astro` e integrações oficiais (`@astrojs/react`, `@astrojs/mdx`, `@astrojs/sitemap`, `@astrojs/check`) devem ser atualizados em conjunto, respeitando integralmente suas `peerDependencies`. |

---

## 3. Pinagem e Reprodutibilidade

Na criação e manutenção do projeto (Fase 1 / Issue #1):

- **`.npmrc` obrigatório na raiz:**

  ```ini
  save-exact=true
  engine-strict=true
  ```

- **`package-lock.json`:** obrigatoriamente versionado no Git.
- **Instalação em CI:** sempre via `npm ci` (nunca `npm install`).
- **`.node-version`:** fixado em `26` (Node 26 Active LTS).
- **`package.json` (`engines.node`):** `"^24.11.0 || ^26.0.0"` (Node 26 LTS como padrão; Node 24 LTS como fallback).

---

## 4. Segurança da Cadeia de Suprimentos (Supply Chain)

- **Dependabot (`.github/dependabot.yml`):**
  - Ecossistemas configurados: `npm` e `github-actions`, com frequência semanal.
  - Política de `cooldown` configurada (`default-days: 7`, `semver-major-days: 90`).
  - Agrupamento de atualizações `minor` e `patch`, ignorando atualizações `major` automáticas.
- **Verificações obrigatórias no CI (GitHub Actions):**
  - `npm ci`
  - `npm audit --audit-level=high`
  - `npm audit signatures`
  - `npm run lint` e `npx astro check`
- **Hardening de Workflows GitHub Actions:**
  - Todas as Actions pinadas pelo **SHA completo do commit** (nunca apenas `@v4` ou `@main`).
  - Permissões restritivas por padrão (`permissions: contents: read`).
- **Segredos e superfície de ataque:**
  - Nenhum segredo, token ou chave privada no repositório.
  - Manter o conjunto de dependências enxuto (ex.: usar `astro/zod` nativo; não instalar `vite` diretamente).
  - A dependência direta de `zod` é permitida **apenas** sob a emenda condicional da Seção 4.1.

### 4.1 Emenda: instância única de `zod` (autorizada em 16/12/2026)

A regra original exigia o uso exclusivo de `astro/zod` e proibia instalar `zod` à parte. Como `astro/zod` é um reexport de `zod/v4` e o pacote compartilhado `@estudemarxismo/shared` declara `zod` como `peerDependency`, o site passou a declarar `zod` diretamente. Para preservar a **instância única** (garantir que a Content Layer valide os schemas exatamente com o `zod` que o Astro usa em runtime), a emenda fixa:

- **Versão única obrigatória:** `zod` é permitido **apenas na versão idêntica à bundlada pelo Astro** (`astro/zod`), com **pin exato** (`"zod": "4.6.7"`). Qualquer **divergência de versão é proibida** — a árvore de dependências do site deve conter **exatamente uma** versão de `zod`.
- **Mitigação de duplicidade:** `overrides` no `package.json` (`"overrides": { "zod": "4.6.7" }`) força toda a árvore a resolver para a versão pinada.

**A emenda é condicional e só permanece válida enquanto os dois guardas existirem:**

- **(a) Guard de CI (obrigatório):** step no workflow `.github/workflows/ci.yml` que **falha** o build quando `npm ls zod --json` acusa **mais de uma** versão de `zod`, com mensagem explicando o motivo (instância única requerida pela Content Layer).
- **(b) `overrides` de `zod` (obrigatório):** `"overrides": { "zod": "4.6.7" }` no `package.json`, forçando a versão única em toda a árvore.

**Remover qualquer um dos dois — o guard de CI (a) ou os `overrides` (b) — invalida automaticamente esta emenda:** o site volta a ficar sujeito à regra original (uso exclusivo de `astro/zod`, sem `zod` instalado à parte). Enquanto a emenda valer, subir a versão de `zod` só é permitido quando o Astro passar a bundlar a **mesma** versão.

**`zod` é estritamente de build (`#38`, Fase 5.4):** a instância única existe para validar a Content Layer em build-time; o bundle do **cliente** não pode conter zod. Por isso as ilhas (`client:*`) e os módulos de runtime do cliente consomem apenas:

- `src/lib/catalog.ts` — catálogo de apresentação (rótulos/metadados), **sem** reexportar `@estudemarxismo/shared/content`; as constantes duplicadas são travadas por `tests/unit/catalog-parity.test.ts`.
- `src/lib/study-guards.ts` — guards TS puros (sem lib) que substituem os schemas zod de `study-storage`/`study-tracks`, com paridade garantida por `tests/unit/study-guards.test.ts`.

`src/lib/content-schemas.ts` permanece como adaptador **de build** (frontmatter Astro, `content.config.ts`, endpoints, testes) e é o único caminho que reexporta os schemas zod. Regressão a evitar: importar **valores** (não apenas tipos) de `content-schemas`/`shared/content` a partir de ilhas — isso reintroduz o zod (~90 KB) no cliente.

---

## 5. Baseline de Navegadores e Progressive Enhancement

- **Navegadores suportados:** Safari/iOS `15.4+`, Chrome/Edge `111+`, Firefox `128+`.
- **Progressive Enhancement:** Astro View Transitions (`<ClientRouter />`) e animações (`motion/react`) devem aprimorar a experiência sem impedir o uso básico.
- **Leitura essencial sem JS:** o conteúdo principal dos textos, ensaios e verbetes deve ser legível em HTML estático puro mesmo sem JavaScript.

---

## 6. Stack Aprovada em 12/12/2026

> Auditoria verificada no registro npm e políticas oficiais em **12/12/2026**. Pacotes sem versão patch exata confirmada abaixo deverão ter a data de publicação verificada via `npm view <pkg> time` durante o scaffold (Issue #1) para respeitar o cooldown de 7 dias.

| Componente | Versão Aprovada | Mais Recente Disponível | Status / Justificativa |
|---|---|---|---|
| **Node.js** | **26 LTS** (`26.14.0` local; fallback `24 LTS`) | `26.14.0` (Active LTS) | Node 26 é **Active LTS** desde 28/10/2026 (EOL 30/04/2029). Node 24 é Maintenance LTS (EOL 30/04/2028). Atende `>=22.23.4` do Astro 7. |
| **Astro** | **7.4.14** *(pin exato)* | `7.5.1` (11/12/2026) | `7.5.0` (10/12) e `7.5.1` (11/12) ainda estão no cooldown de 7 dias. `7.4.14` (01/12/2026) é estável e madura; subir para `7.5.x` somente após **18/12/2026**. *(Astro 6.4.8 recebe apenas patches de segurança até o Astro 8.)* |
| **TypeScript** | **6.0.3** | `7.0.2` (08/07/2026) | **TS 7 é incompatível:** `@astrojs/check@0.9.12` exige `^5.0.0 \|\| ^6.0.0` e `typescript-eslint@8.75.0` exige `<6.1.0`. `6.0.3` (16/04/2026) garante compatibilidade total. |
| **React / React DOM** | **19.3.1** (linha `19.3.x`) | `19.3.1` (14/10/2026) | Linha `19.3` lançada em 09/09/2026 (> 90 dias); `19.3.1` publicada em 14/10/2026 e suportada por `@astrojs/react`. |
| **Motion (`motion/react`)** | **14.14.0** (linha `14.14.x`) | `15.0.2` (08/12/2026) | **`15.0.0` lançada em 04/12/2026** (major com 8 dias). Linha `14` estável desde 02/10/2026 com peer `react ^18 \|\| ^19`. **Motion 15.x proibida até ≥ 04/03/2027.** |
| **Tailwind CSS & `@tailwindcss/vite`** | **4.3.5** | `4.3.5` (06/11/2026) | Linha v4 estável desde 21/01/2025; `4.3.5` com > 30 dias desde a publicação e suporte a fallbacks para navegadores da baseline. |
| **`@tailwindcss/typography`** | **0.5.x** *(confirmar no scaffold via `npm view @tailwindcss/typography time`)* | `0.5.20` | Pacote `0.x` maduro e oficial; usar com pin exato após checar cooldown de 7 dias. |
| **`@astrojs/react`** | **7.1.10** *(ou última `7.1.x` compatível após checar `time`)* | `7.1.10` (10/12/2026) | Nota: `7.1.10` foi publicada em 10/12/2026; validar no scaffold versão com ≥ 7 dias e compatível com `astro@7.4.14` e `react@19.3.1`. |
| **`@astrojs/mdx`** | **8.1.x** *(confirmar no scaffold via `npm view @astrojs/mdx@8.1 version peerDependencies`)* | `8.2.0` (10/12/2026) | **`8.2.0` exige `astro ^7.5.0`** (incompatível com `7.4.14`). Usar a última `8.1.x` compatível com `astro@7.4.14` e com ≥ 7 dias. |
| **`@astrojs/sitemap`** | **3.7.x anterior** *(confirmar no scaffold via `npm view @astrojs/sitemap time`)* | `3.7.8` (11/12/2026) | `3.7.8` foi publicada em 11/12/2026 (< 7 dias). Usar versão `3.7.x` imediatamente anterior com ≥ 7 dias. |
| **`@astrojs/check`** | **0.9.x** *(confirmar no scaffold via `npm view @astrojs/check time`)* | `0.9.12` | Compatível com `typescript ^5.0.0 \|\| ^6.0.0`. |
| **ESLint + Ecossistema** | **ESLint 10.x** (≥ 7 dias) + `typescript-eslint` `8.75.x` + `eslint-plugin-astro` `3.2.x` + `eslint-plugin-jsx-a11y` | `eslint 10.17.0` | `eslint-plugin-astro@3.2.3` exige `eslint >= 10.0.0`, `typescript-eslint >= 8.61.0` e `eslint-plugin-jsx-a11y >= 6.10.2`. `typescript-eslint` exige `typescript < 6.1.0`. |
| **`@floating-ui/react`** | **0.27.20** *(pin exato)* | `0.27.20` (11/07/2026) | Linha `0.x` estável oficial e madura (> 5 meses desde a publicação). |
| **Pagefind** | **1.6.0** | `1.6.0` (01/11/2026) | Publicada em 01/11/2026 (> 7 dias); indexação estática em build-time sem servidor. |
| **Zod / Vite** | **`zod` pinado na versão do Astro (emenda §4.1)** / **Vite transitivo do Astro** | — | `zod` como dependência direta é permitido **apenas** sob a emenda condicional da §4.1: versão idêntica à bundlada pelo Astro + `overrides`, mantendo instância única. O `vite` permanece transitivo do Astro (não instalar diretamente). |
| **Hospedagem** | **Cloudflare Workers (Static Assets)** | — | Substitui Cloudflare Pages conforme recomendação oficial da Cloudflare para novos projetos (Pages fica restrito a projetos legados). Output estático (`./dist`) via `wrangler.jsonc`, gratuito e com Workers Builds. |
| **CLI Cloudflare** | **Wrangler 4.x** (≥ 7 dias; confirmar no scaffold) | `4.173.1` (10/12/2026) | Estável e GA. `4.173.1` é de 10/12/2026; usar patch `4.x` com ≥ 7 dias. **CLI `cf` (beta) é proibido.** |
| **Testes Unitários / Componentes** | **Vitest `5.1.2`** + **`@testing-library/react 16.3.3`** | `vitest 5.1.2` (`25/11/2026`) | `vitest 5.0.0` saiu em `03/09/2026` (100 dias > 90 dias), aceita `vite ^8` (Astro 7) e Node `>=24`. `@testing-library/react 16.3.3` publicada em `27/08/2026`. |
| **Matchers & DOM de Teste** | **`@testing-library/jest-dom 7.0.1`** + `user-event 14.6.x` (≥ 7d) + `jsdom` (≥ 7d) | `jest-dom 8.0.0` (`19/11/2026`), `jsdom 31.2.0` (`11/12/2026`) | `jest-dom 8.0.0` tem apenas 23 dias (< 90d major) — proibida até ≥ `17/02/2027` + patch. `user-event 14.6.15` (`10/12`) e `jsdom 31.2.0` (`11/12`) estão no cooldown de 7 dias; confirmar patch anterior no scaffold. |
| **Testes E2E & A11y** | **`@playwright/test 1.65.2`** + **`@axe-core/playwright 4.14.1`** | `playwright 1.66.0` (`10/12/2026`) | `1.66.0` está no cooldown de 7 dias → usar `1.65.2` (confirmar data no scaffold). `@axe-core/playwright 4.14.1` publicada em `24/11/2026` (> 7 dias). |
| **Gate Pré-Commit** | **Husky `9.1.7`** | `9.1.7` (`18/11/2024`) | Linha madura e estável para impor lint, checagem de tipos e testes antes de cada commit. |

---

## 7. Política de Testes Obrigatórios & Gate Pré-Commit

> **Regra fundamental do projeto:** **nenhum código pode ser commitado sem passar em 100% dos testes, lint e checagem de tipos.** Todo código novo ou alterado deve incluir testes automatizados correspondentes.

### 7.1 O que deve ser testado obrigatoriamente

- **Lógica pura, utilitários e schemas (`Vitest`):** cálculos de progresso de leitura (incluindo páginas curtas `docHeight <= 0`), persistência de tema/preferências, filtros multi-eixo, validação de schemas Zod das Content Collections e camada IndexedDB de anotações.
- **Ilhas React interativas (`Vitest` + `Testing Library`):** `AtlasAccordionHome`, `ConceptGraph`, `ThemeToggle` (Papel/Arquivo/Sépia), `FocusModeController` (atalho `F` e Lanterna de Leitura), `ReadingPopovers` (balões de glossário e notas de rodapé por delegação sobre o HTML estático, com garantia de IDs únicos para termos repetidos), `IsotypeDiagram`, `MediaLightbox`, `SearchModal` e `DialecticalTimeline`.
- **Fluxos críticos, responsividade e acessibilidade (`Playwright` + `@axe-core/playwright`):** renderização sem erros de console, troca de temas independente do SO, navegação por teclado (`Tab`, `Esc`, `F`, `T`), layout mobile `375px` sem overflow horizontal nem sobreposição sobre texto, e auditoria automatizada WCAG 2.2 AA nos 3 temas.

### 7.2 Gate Automático Antes de Cada Commit & Sincronização GitHub (`Husky`)

1. Hook `.husky/pre-commit` obrigatório executando:
   - `npm run lint`
   - `npx astro check`
   - `npm test` (suíte completa de testes unitários e de componentes via Vitest)
2. É **proibido** usar `--no-verify` para pular testes ou lint que estejam falhando.
3. **Sincronização obrigatória a cada commit:** imediatamente após cada commit validado, executar `git push` para sincronizar o repositório local com o GitHub (`estudemarxismo/site`), verificando `git status -sb` limpo e atualizado com `origin`.
4. No **CI (GitHub Actions)**, além do gate acima, rodam `npm run build`, `npm run test:e2e` (Playwright + axe-core), `npm audit --audit-level=high` e `npm audit signatures`.
5. **Definition of Done (DoD) de qualquer Issue de código:** implementação + testes automatizados cobrindo o comportamento e casos de borda + todos os testes, lint e `astro check` passando antes do commit + `git push` sincronizado no GitHub.

---

## 8. Privacidade by Design, LGPD, GDPR & Progresso Local de Estudo

> **Regra obrigatória:** O `estudemarxismo.com.br` cumpre integralmente a **LGPD** (Lei nº 13.709/2018) e o **GDPR** (Regulamento UE 2016/679) pelo princípio mais forte possível: **minimização extrema de dados — não coletar dados pessoais que não sejam estritamente necessários.**

### 8.1 Diretrizes Obrigatórias de Privacidade

- **Sem área de membros, sem login e sem contas de usuário:** o site não mantém cadastro, banco de dados de usuários nem perfis em servidor.
- **Zero cookies de rastreamento ou publicidade:** proibidos Google Analytics, pixels de redes sociais, scripts de anúncios e qualquer rastreamento entre sites (*cross-site tracking*).
- **Zero vazamento para CDNs externas:** fontes tipográficas são **100% self-hosted** (`public/fonts/*.woff2`, sem Google Fonts); ícones são bundled em SVG.
- **Mídia externa sob consentimento (Click-to-Load Facade):** videoaulas hospedadas externamente (ex.: YouTube) **nunca** carregam `<iframe>`, scripts ou cookies automaticamente ao abrir a página. O site exibe uma capa estática local (thumbnail ISOTYPE) e só carrega o player (via `youtube-nocookie.com`) após clique explícito do leitor com aviso transparente.
- **Métricas agregadas e anônimas:** uso exclusivo de **Cloudflare Web Analytics** (sem cookies, sem fingerprinting e sem armazenamento de dados pessoais).
- **Transparência:** página dedicada `/privacidade/` em linguagem clara listando exatamente o que é salvo localmente no navegador do leitor.

### 8.2 Arquitetura de Progresso de Estudo Local-First (Sem Login)

Para oferecer continuidade de estudo sem coletar dados no servidor, todo o progresso e anotações ficam **exclusivamente no navegador do leitor**:

| Armazenamento Local | Dados Salvos | Finalidade |
|---|---|---|
| **`localStorage`** | `tema` (`papel` / `dark` / `sepia`; aliases legados `claro`/`escuro` são migrados silenciosamente na leitura), `tamanhoFonte`, `entrelinha`, `modoFoco`, `lanternaLeitura` e resumo leve da última leitura | Carregamento instantâneo (sem flash visual) das preferências de leitura |
| **`IndexedDB`** *(com fallback seguro em `localStorage`)* | **Progresso de Estudo** (obras/capítulos iniciados e concluídos, `%` e posição de leitura, trilhas em andamento, lista "Continuar de onde parou") + **Anotações & Grifos** | Suporta grande volume de estudos/notas offline sem travar a interface |

- **Controle total e portabilidade do leitor:**
  - **Exportar Backup (`.json` / `.md`):** permite ao leitor salvar seu progresso e anotações para levar a outro dispositivo ou importar no Obsidian/Notion.
  - **Importar Backup (`.json`):** restaura progresso e notas localmente em outro navegador, com validação de schema Zod antes da gravação.
  - **Limpar Dados Locais:** botão de 1 clique (com confirmação) para apagar integralmente `localStorage` e `IndexedDB` do site.
- **Cobertura de testes obrigatória:** a camada de persistência local (`localStorage`/`IndexedDB`), o fallback em modo anônimo/storage indisponível e a exportação/importação de backup devem ser 100% cobertos por testes automatizados (`Vitest`).

---

## 9. Curadoria Editorial, Direitos Autorais & Uso do `marxists.org` (MIA)

> **Licença padrão do conteúdo autoral do site:** **Creative Commons Atribuição-CompartilhaIgual 4.0 Internacional (`CC BY-SA 4.0`)** — escolhida por ser 100% compatível com o material de voluntários do **Marxists Internet Archive (`marxists.org`)** e da Wikipédia (sem a cláusula `NC`, que entraria em conflito com o *ShareAlike* de `CC BY-SA`).

### 9.1 Regras de Triagem para Importação do `marxists.org` (MIA)

A importação em bloco/cega é **proibida**. Todo documento precisa passar por triagem individual antes de entrar em `src/content/`:

| Categoria no MIA | Ação Permitida | Requisitos Obrigatórios |
|---|---|---|
| **1. Domínio Público** *(obra original e tradução em domínio público)* | ✅ **Importar** | Creditar o **Marxists Internet Archive**, incluir `fonte_url` exata e listar transcritores/revisores informados na página. |
| **2. Material de Voluntários do MIA (`CC BY-SA`)** *(traduções originais de voluntários, introduções, notas)* | ✅ **Importar** | Atribuição completa (autor, tradutor/voluntário, MIA + `fonte_url`) e manutenção sob licença compatível **`CC BY-SA 4.0`**. |
| **3. Copyright de Terceiros** *(editoras, herdeiros ou autorizações exclusivas para o MIA)* | ❌ **Não copiar** | Publicar **guia de estudo/resumo autoral** no `estudemarxismo.com.br` com link externo para leitura no `marxists.org` ou na editora. |

### 9.2 Cuidado Específico com Traduções no Brasil (LDA — Lei nº 9.610/1998)

- No Brasil, a tradução possui **direito autoral próprio** (domínio público apenas em 1º de janeiro do ano seguinte aos **70 anos da morte do tradutor**).
- Mesmo quando o autor original (ex.: Marx, Engels, Lênin, Rosa Luxemburgo) está em domínio público, é obrigatório verificar no cabeçalho/rodapé do texto no `marxists.org/portugues/` se a tradução é livre (`CC BY-SA` de voluntários ou domínio público) antes de importar.

### 9.3 Atribuição Obrigatória no Frontmatter (`astro/zod`) & Imagens

- Todo arquivo de texto/verbete deve declarar e validar em build-time:
  - `licenca`: `"Dominio Publico"` | `"CC BY-SA 4.0"`
  - `fonte_nome`: ex. `"Marxists Internet Archive (MIA)"` (ou `"Autoral — Estude Marxismo"`)
  - `fonte_url`: URL direta da página de origem (quando importado)
  - `tradutores` e `transcritores_mia`: créditos nominais quando aplicável
  - `revisao_direitos_autorais`: `true` (confirmação obrigatória de triagem antes da publicação)
- **Bloco automático de procedência:** o `ReadingLayout.astro` renderiza no rodapé de cada texto os créditos de fonte, tradução, transcrição e licença diretamente a partir do frontmatter.
- **Imagens:** não importar imagens sem procedência verificada do MIA; priorizar ilustrações autorais em **SVG ISOTYPE** ou arquivos confirmados em Domínio Público / Wikimedia Commons com atribuição.

---

## 10. Calendário de Revisão

- **Mensal:** revisão de PRs do Dependabot (`npm` e `github-actions`) respeitando cooldown de 7 dias para minor/patch e verificação de `npm audit`.
- **Trimestral:** checagem de datas de LTS/EOL (Node 26 LTS EOL em `30/04/2029`; Node 24 LTS EOL em `30/04/2028`).
- **Marcos específicos agendados:**
  - **Após 18/12/2026:** avaliar atualização `astro 7.4.14 → 7.5.x` junto com `@astrojs/mdx 8.2.x`, `@astrojs/sitemap 3.7.8+` e `@playwright/test 1.66.x`.
  - **A partir de 17/02/2027:** reavaliar `@testing-library/jest-dom 8.x` (após ≥ 90 dias + ≥ 1 patch).
  - **A partir de 04/03/2027 (≥ 90 dias do `15.0.0`):** reavaliar adoção do **Motion 15.x** caso haja patches e compatibilidade plena.
  - **Futuro (condicional):** reavaliar **TypeScript 7.x** apenas quando `@astrojs/check` e `typescript-eslint` declararem suporte oficial em `peerDependencies`.

---

## 11. Versionamento do Produto (semver a cada commit)

> **Regra do dono (18/12/2026):** a versão do **produto** é atualizada **a cada commit de mudança**,
> de acordo com o que foi realizado, seguindo o **Semver**. O *bump* entra no **mesmo commit** da
> mudança — **nunca** por automação (CI, Dependabot ou workflow de release).
>
> *(Substitui o critério anterior de "bump manual por marco": a partir de 18/12/2026 todo commit de
> mudança bumpa a versão — a mecânica está na §11.2.)*

- **Fonte única da verdade:** o campo `version` do `package.json` (hoje **`0.6.0`**), mantido em
  sincronia com o `package-lock.json`. O `version` do lock acompanha o do `package.json`
  (`npm version <tipo> --no-git-tag-version` atualiza os dois; se o npm reescrever flags `peer`/`dev`
  alheias ao nosso diff, edite só as duas linhas de `version` à mão para manter o lock limpo).
- **Semver em `v0.y.z`** enquanto a plataforma estiver em beta (ver o topo do `CHANGELOG.md`).

### 11.1 Mapeamento tipo de commit → *bump*

| Tipo de commit (*Conventional Commits*) | *Bump* **Semver** | Exemplo |
| :--- | :--- | :--- |
| `feat` | **MINOR** | `0.2.0 → 0.3.0` (nova funcionalidade) |
| `fix`, `perf`, `refactor` | **PATCH** | `0.2.0 → 0.2.1` (correção / performance / refatoração) |
| breaking — `!` no tipo/escopo **ou** `BREAKING CHANGE:` no corpo | **MAJOR** — **em `0.x`, MINOR** | em `0.x`: `0.2.0 → 0.3.0`; a partir de `1.0.0`: `1.0.0 → 2.0.0` |
| `docs`, `chore`, `ci`, `test`, `style` | **sem *bump*** | documentação, manutenção, CI, testes, formatação |

> Em `v0.y.z` (beta) ainda não há API pública estável: uma mudança incompatível (*breaking*) vira
> **MINOR**, conforme o *Semver* §4 — o `MAJOR` só passa a valer a partir de `1.0.0`.

### 11.2 Mecânica (o *bump* entra no **mesmo commit** da mudança)

1. Faça a mudança de código/documentação.
2. Rode o *bump* **sem** criar tag nem commit do npm:

   ```bash
   npm version <patch|minor|major> --no-git-tag-version
   ```

   Isso atualiza `package.json` **e** `package-lock.json` de uma vez.
3. Atualize o `CHANGELOG.md` (bloco `[Unreleased]`).
4. **Um único commit** carrega a mudança + `package.json` + `package-lock.json` (+ `CHANGELOG.md`),
   com a mensagem *Conventional Commits* correspondente.

**Exemplos (2–3 linhas cada):**

```bash
# feat → MINOR (0.2.0 → 0.3.0): bump no mesmo commit da mudança
npm version minor --no-git-tag-version
git commit -m "feat(busca): destaque de termos no resultado"

# fix/perf/refactor → PATCH (0.3.0 → 0.3.1): bump no mesmo commit
npm version patch --no-git-tag-version
git commit -m "fix(sw): /manutencao network-only"

# docs/chore/ci/test/style → SEM bump (versão inalterada)
git commit -m "docs(politica): mapeamento tipo→bump"
```

- **O rodapé identifica cada deploy:** a versão em produção aparece como
  **`v<semver> · <sha> · <data>`** (ex.: `v0.2.0 · 8c11ce3 · 18/12/2026 15:34`). O **SHA** do commit
  é o identificador **imutável** de cada deploy; a versão é só o rótulo humano. Mecânica do
  rodapé: `src/lib/app-version.ts` + `SiteFooter.astro` (`docs/DEPLOY.md` §3.1).
- **Proibido bump automático:** nenhuma automação altera `version`. A tag de Release (`vX.Y.Z`,
  cortada manualmente via `cut-release.yml`) é derivada da última tag e é **independente** do bump de
  `package.json` — a tag **não** substitui a atualização da versão do produto.
- **Sem efeito nas §2/§3/§6:** subir a versão do produto **não** autoriza subir dependências — o
  cooldown, a pinagem exata e a stack aprovada continuam valendo integralmente.
