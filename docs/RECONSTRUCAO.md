# Guia de Reconstrução do Site — do zero ao deploy

> **Objetivo:** dar a um dev que **nunca viu** o projeto o caminho completo para clonar, rodar, entender a estrutura, autorar conteúdo, validar qualidade e publicar o `estudemarxismo.com.br`.
>
> **Fonte da verdade:** este guia descreve o **código real** do repositório (`estudemarxismo/site`). Onde o tema já tem documento próprio, este guia **linka em vez de duplicar** (ver [§10 Referências](#10-referências)).
>
> **Escopo:** todo o fluxo técnico do portal público estático. O painel editorial (CMS) é um repositório separado — ver [§1.3](#13-o-que-vive-aqui-e-o-que-vive-no-cms).

---

## 1. Visão geral

### 1.1 O que é o site

Portal **estático** de estudo do Marxismo em PT-BR (com base preparada para ES/EN):

- **Astro 7.4.14** em modo SSG (sem servidor de aplicação) — `package.json:30`, `astro.config.mjs:8`
- **Ilhas React 19.3.1** (hidratação pontual via `@astrojs/react`) — `package.json:33`, `src/components/islands/`
- **Conteúdo tipado** na Content Layer (Zod) — `src/content.config.ts`
- **Busca full-text estática** com **Pagefind 1.6.0**, gerada no build (`package.json:13`)
- **Hospedagem** em **Cloudflare Workers (Static Assets)**, plano Free — `wrangler.jsonc`

O HTML do corpo do texto é servido **sem hidratação** (progressive enhancement): a leitura essencial funciona sem JavaScript (ver [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) §5).

### 1.2 Arquitetura de build e deploy

```text
                 ┌─────────────────────────────────────────────┐
   push/merge →  │ src/content/*.{md,mdx,json}  (Zod valida)   │
                 │ src/pages/**                 (rotas Astro)  │
                 │ src/components/islands/**    (React islands)│
                 └───────────────────────┬─────────────────────┘
                                         │  npm run build
                                         ▼
                 ┌─────────────────────────────────────────────┐
                 │  astro build  →  dist/  (HTML/CSS/JS/… )     │
                 │  pagefind --site dist  →  índice de busca    │
                 └───────────────────────┬─────────────────────┘
                                         │  wrangler deploy
                                         ▼
                 ┌─────────────────────────────────────────────┐
                 │  Cloudflare Workers (Static Assets)          │
                 │  projeto "estudemarxismo" → produção         │
                 └─────────────────────────────────────────────┘
```

O build **não** roda no painel da Cloudflare: é disparado pelo **GitHub Actions** (`ci.yml` → `deploy.yml`). O modelo completo, com kill-switch, rollback e previews, está em [`DEPLOY.md`](./DEPLOY.md) — este guia apenas resume em [§7](#7-deploy).

### 1.3 O que vive aqui e o que vive no CMS

| Peça | Onde vive | Observação |
| :--- | :--- | :--- |
| **Portal público** (este repo) | `estudemarxismo/site` | Estático, público, Cloudflare Workers. |
| **Painel editorial / administrativo** | `estudemarxismo/cms` | Monorepo (React + Hono + SQLite/Drizzle). **Outro repositório.** |
| **Contratos de conteúdo (Zod)** | `@estudemarxismo/shared` (pacote) | Consumido pelos dois (site e CMS). Ver [§4.3](#43-contrato-do-pacote-vs-camada-local). |

O CMS publica rascunhos aprovados serializando `src/content/` e abrindo um Pull Request neste repositório. O merge (com CI verde) é o que dispara o deploy do portal.

---

## 2. Pré-requisitos

| Requisito | Versão / detalhe | Como é fixado no repo |
| :--- | :--- | :--- |
| **Node.js** | `26` (LTS) — fallback `24.11+` | `.node-version` (conteúdo: `26`) + `engines` em `package.json:8-10` (`^24.11.0 \|\| ^26.0.0`) |
| **npm** | o que vem com o Node | `package-lock.json` + `.npmrc` (`save-exact=true`, `engine-strict=true`) |
| **Gerenciador de versões (opcional)** | `nvm`/`fnm`/`volta` leem `.node-version` | — |
| **Conta Cloudflare** | apenas para **deploy** (não para rodar local) | Cloudflare → API Token + Account ID (ver [`DEPLOY.md`](./DEPLOY.md) §3) |
| **Token de registry** | `NODE_AUTH_TOKEN` com permissão `packages:read` | necessário porque o site consome `@estudemarxismo/shared` (registry privado) |

> **Por que o token é necessário?** O site depende de `@estudemarxismo/shared` (pin `1.3.0`, `package.json:26`), publicado no **GitHub Packages** privado. Sem autenticação, o `npm ci`/`npm install` falha com `401`/`403`. Ver [§3.2](#32-token-do-registry-npm).

**Comandos de verificação rápida:**

```bash
node -v          # deve casar com .node-version (26.x ou 24.11+)
npm -v
```

---

## 3. Setup local

### 3.1 Clonar e configurar

```bash
git clone https://github.com/estudemarxismo/site.git
cd site
```

O repositório já traz um `.npmrc` versionado que **escopa o registry** — confira o conteúdo:

```ini
# .npmrc
save-exact=true
engine-strict=true
@estudemarxismo:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

O escopo `@estudemarxismo` aponta para o GitHub Packages e o token é lido da variável de ambiente `NODE_AUTH_TOKEN` (nunca hardcode o token no arquivo). **Não** commite um `.npmrc` com token literal.

### 3.2 Token do registry (npm)

Crie um **Personal Access Token (classic)** no GitHub com o escopo **`read:packages`** (Settings → Developer settings → Personal access tokens). Em seguida exporte a variável:

**PowerShell (Windows):**

```powershell
$env:NODE_AUTH_TOKEN = "ghp_seu_token_aqui"
```

**bash (macOS/Linux/Git Bash):**

```bash
export NODE_AUTH_TOKEN="ghp_seu_token_aqui"
```

> O token é **só para a sessão do terminal**. Para persistir, use o gerenciador de segredos do seu sistema — não escreva o token no `.npmrc` versionado.

### 3.3 Instalar e rodar

```bash
npm ci            # instala exatamente o package-lock.json (reprodutível)
# ou, para desenvolvimento sem lock estrito:
npm install

npm run dev       # servidor Astro em http://localhost:4321
npm run build     # gera dist/ + índice Pagefind
npm run preview   # pré-visualiza o dist/ (também testa o PWA /sw.js)
```

Scripts disponíveis (`package.json:11-21`):

| Script | Comando real | Para que serve |
| :--- | :--- | :--- |
| `npm run dev` | `astro dev` | Servidor de desenvolvimento (HMR). |
| `npm run build` | `astro build && pagefind --site dist` | Build de produção + índice de busca. |
| `npm run preview` | `astro preview` | Serve o `dist/` localmente. |
| `npm run check` | `astro check` | Type-check + validação da Content Layer. |
| `npm run lint` | `eslint .` | ESLint 10 (Astro + jsx-a11y). |
| `npm test` | `vitest run` | Testes unitários/de componente. |
| `npm run test:watch` | `vitest` | Vitest em modo watch. |
| `npm run test:e2e` | `playwright test` | E2E + acessibilidade (axe). |
| `prepare` | `husky` | Instala o hook `pre-commit`. |

O hook **`pre-commit`** (`.husky/pre-commit`) roda `npm run lint && npx astro check && npm test` — ou seja, um commit não passa se lint, tipos ou testes falharem.

---

## 4. Estrutura do projeto

```text
estudemarxismo-site/
├── astro.config.mjs        # site, i18n (pt-br padrão; es/en), integrações, Tailwind via Vite
├── wrangler.jsonc          # config do Worker (name: "estudemarxismo", assets → ./dist)
├── .node-version / .npmrc  # versão de Node e registry escopado
├── src/
│   ├── content.config.ts   # definição das 5 coleções + loaders (glob)
│   ├── content/            # ACERVO EDITORIAL (markdown/JSON) — 5 coleções
│   ├── data/               # dados estruturais em TS (navegação, seções, trilhas, glossário)
│   ├── lib/                # schemas (adaptador), grafo, busca, temas, storage, RSS/SEO
│   ├── components/         # Astro (.astro) + islands/ (React .tsx) + mdx/ (auxiliares MDX)
│   ├── layouts/            # layouts (ex.: BaseLayout, ReadingLayout)
│   ├── pages/              # ROTAS (file-based routing do Astro)
│   ├── i18n/               # textos auxiliares por idioma
│   └── styles/             # CSS/Tailwind
├── public/                 # assets servidos crus (_headers, fonts/, og/, brand/, sw.js, …)
├── scripts/                # utilitários de build/CI (guards, serve-dist, geração de OG/PDF)
├── tests/                  # unit/ (Vitest) e e2e/ (Playwright + axe)
└── docs/                   # documentação viva do portal (este guia incluso)
```

### 4.1 `src/content/` — as 5 coleções

Definidas em `src/content.config.ts`, todas com loader `glob` e `generateId` via `normalizeContentSlug` (slugs canônicos, sem acento/sufixo):

| Coleção | Diretório base | Padrão de arquivo | Schema (`content.config.ts`) |
| :--- | :--- | :--- | :--- |
| `textos` | `./src/content/textos` | `**/*.mdx` | `textoSchema` (`:13-20`) |
| `trilhas` | `./src/content/trilhas` | `**/*.json` | `trilhaSchema` (`:22-29`) |
| `glossario` | `./src/content/glossario` | `**/*.{md,mdx}` | `glossarioSchema` (`:31-38`) |
| `analises` | `./src/content/analises` | `**/*.mdx` | `analiseSchema` (`:40-47`) |
| `timeline` | `./src/content/timeline` | `**/*.json` | `timelineSchema` (`:49-56`) |

O conteúdo é organizado por idioma dentro de cada coleção (ex.: `src/content/textos/pt-br/…`). O acervo piloto atual conta com **10 textos**, **13 análises**, **30 verbetes**, **4 trilhas** e **12 marcos** de linha do tempo.

### 4.2 `src/data/` — dados estruturais (não são conteúdo editorial)

Arquivos TS que alimentam navegação e taxonomia local: `navigation.ts`, `sections.ts`, `tracks.ts`, `glossary.ts`. São **código**, não coleções — mudanças aqui passam por PR normal, não pelo fluxo editorial.

### 4.3 Contrato do pacote vs. camada local

`src/lib/content-schemas.ts` é um **adaptador fino**:

- **Reexporta integralmente** os contratos Zod do pacote: `export * from '@estudemarxismo/shared/content'` (`content-schemas.ts:16`). Os schemas `textoSchema`, `analiseSchema`, `glossarioSchema`, `trilhaSchema`, `timelineSchema`, enums (`CATEGORIAS_PRINCIPAIS`, `NIVEIS_LEITURA`, `LICENCAS`, `STATUS_CONTEUDO`, `IDIOMAS`, …) e helpers (`normalizeContentSlug`, `slugifyAuthorName`, …) **vivem no pacote**, não neste repo.
- **Permanece local** apenas a camada de **apresentação/UI** que não é contrato de dados (`content-schemas.ts:8-10`):
  - `CATEGORY_META` — rótulos, numeração e tokens de cor das 6 categorias (`content-schemas.ts:37-86`)
  - `classifyHistoricalPeriod(year)` — agrupa um ano em um período histórico (`content-schemas.ts:95-126`)
  - os tipos associados `CategoryToken`, `CategoryMeta`, `HistoricalPeriod`

> **Regra de ouro:** se você precisa de um **campo de dados novo** no frontmatter, ele nasce no pacote `@estudemarxismo/shared` (contrato consumido pelo CMS também). Se é só **apresentação** (cor, número, agrupamento visual), fica local.

### 4.4 `components/` e `pages/`

- **`src/components/`** — componentes Astro server-side (ex.: `SiteHeader.astro`, `SiteFooter.astro`, `Termo.astro`, `Breadcrumbs.astro`).
- **`src/components/islands/`** — ilhas React interativas (ex.: `ThemeToggle.tsx`, `SearchModal.tsx`, `ConceptGraph.tsx`, `AudioReaderPlayer.tsx`, `ChronoRuler.tsx`).
- **`src/components/mdx/`** — componentes auxiliares usados dentro do MDX (`HeadingH2.astro`, `NotaRef.astro`, `NotaItem.astro`, `TextoParalelo.astro`).
- **`src/pages/`** — rotas file-based. Principais: `index.astro` (home), `estudo/[...slug].astro` (leitura longa), `glossario/`, `analises/`, `trilhas/`, `linha-do-tempo/`, `mapa-do-conhecimento/`, `textos/{autores,periodos,temas}/`, além de `rss.xml.ts`, `robots.txt.ts` e `api/search-fallback.json.ts`.

---

## 5. Autoria de conteúdo

> O guia editorial **passo a passo** (com exemplos e revisão) é o [`CONTRIBUTING.md`](../CONTRIBUTING.md) e o [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md). Esta seção resume o que o **schema** exige.

### 5.1 Onde depositar cada tipo

| Tipo | Diretório | Formato |
| :--- | :--- | :--- |
| Textos clássicos curados | `src/content/textos/pt-br/` | `.mdx` |
| Análises / guias / dossiês / perfis | `src/content/analises/pt-br/` | `.mdx` |
| Verbetes do Glossário Crítico | `src/content/glossario/pt-br/` | `.md` |
| Trilhas de estudo | `src/content/trilhas/pt-br/` | `.json` |
| Marcos da Linha do Tempo | `src/content/timeline/pt-br/` | `.json` |

### 5.2 Bloco comum de licença/atribuição (presente nas 5 coleções)

Todo arquivo precisa declarar estes campos (validados em build-time pela Content Layer):

| Campo | Tipo | Obrigatório | Notas |
| :--- | :--- | :--- | :--- |
| `licenca` | `"Dominio Publico"` \| `"CC BY-SA 4.0"` | ✅ | Licença do material de origem. |
| `fonte_nome` | string | ✅ | Ex.: `"Marxists Internet Archive (MIA)"` ou `"Autoral — Estude Marxismo"`. |
| `fonte_url` | URL | — | URL direta da origem (quando importado). |
| `tradutores` | string[] | default `[]` | Créditos nominais. |
| `transcritores_mia` | string[] | default `[]` | Créditos nominais. |
| `revisao_direitos_autorais` | boolean | ✅ | Confirmação de triagem antes de publicar. |
| `status` | `rascunho`\|`publicado`\|`arquivado`\|`excluido` | default `rascunho` | Rascunho não é publicado. |
| `idioma` | `pt-br`\|`es`\|`en` | default `pt-br` | — |
| `categoria_principal` | uma das 6 categorias | ✅ | `materialismo-historico`, `economia-politica`, `filosofia-dialetica`, `historia-movimentos`, `teoria-critica`, `questao-nacional-colonial`. |
| `conceitos_chave` | string[] | default `[]` | Nós do grafo. |
| `relacionados` | string[] | default `[]` | Referências a outros slugs. |
| `deleted_at` | datetime | — | Soft delete (uso do CMS). |

> **Direitos autorais (regra inegociável):** texto integral só em **Domínio Público** ou **`CC BY-SA`** do MIA, com atribuição completa; obras com copyright de terceiros entram apenas como **guia autoral** (`tipo: 'guia'`). Ver [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) §9.

### 5.3 Campos por coleção (além do bloco comum)

**`textos` (`.mdx`):** `titulo` ✅, `titulo_curto` —, `resumo` ✅, `autor` ✅, `autor_slug` ✅, `autores[]` (opcional, refs `{nome,slug}`), `ano` ✅, `nivel_leitura` ✅ (`iniciante`\|`intermediario`\|`avancado`), `tempo_leitura_min` ✅, `audio_url`/`audio_narrador`/`audio_duracao` —, `pre_requisitos[]`, `proximo_topico` —, `diagramas[]` (`{id,titulo,tipo:'dmd'|'jornada'}`), `video` — (`{id,youtubeId,titulo,palestrante,duracao,resumo}`), `recursos_externos[]` (`{kind:'Podcast'|'Aula'|'Acervo',title,source,description,href,duration?}`).

**`analises` (`.mdx`):** igual a `textos`, mas com **`tipo`** ✅ (`guia`\|`dossie`\|`biografia`\|`ensaio`) no lugar dos campos de áudio/vídeo/diagrama. Sem `diagramas`/`video`/`recursos_externos`.

**`glossario` (`.md`)**: `termo` ✅, `definicao_curta` ✅, `nivel_leitura` (default `iniciante`), `tempo_leitura_min` (default), `pre_requisitos[]`, `proximo_topico` —. **Não** tem autor/ano/tipo.

**`trilhas` (`.json`):** `titulo` ✅, `resumo` ✅, `perfil` ✅ (`total-iniciante`\|`pouco-tempo`\|`intermediario`\|`avancado`), `ritmo_sugerido` ✅, `tempo_total_min` ✅, `pre_requisitos[]`, `etapas[]` ✅ — cada etapa `{ordem, titulo, ref, tempo_min, objetivo, pergunta_reflexao?, quiz?}` em que `quiz` = `{pergunta, opcoes[], resposta_correta, explicacao}` (`ref` aponta para o slug de um texto/análise).

**`timeline` (`.json`):** `ano` ✅, `ano_fim` —, `titulo` ✅, `titulo_curto` —, `subtitulo` —, `local_publicacao` —, `conceito_destaque` —, `impacto` —, `trilha_temporal` ✅ (`teorico`\|`historico`), `resumo` ✅, `explorador_isotype` — (`variant: 'workday' | 'polarity' | 'sequence'`, cada variante com seu conjunto de campos).

### 5.4 MDX, componentes e grafo

- Componentes MDX disponíveis: `<Termo id="…">` (linka verbete do glossário), `<NotaRef>` / `<NotaItem>` (notas de rodapé), `<TextoParalelo>` (trechos no idioma original). Exemplos reais de uso estão nos arquivos de `src/content/textos/pt-br/`.
- **Grafo do conhecimento:** conectado por `conceitos_chave`, `relacionados`, `pre_requisitos` e `proximo_topico` (mais `ref`/`etapas` nas trilhas). A lib `src/lib/content-graph.ts` monta o grafo e a página `/mapa-do-conhecimento/` o renderiza.
- **Validações automáticas** (nos testes de integridade, `tests/unit/content-repository-integrity.test.ts`): integridade dos schemas Zod, créditos/licenças MIA, existência das referências entre slugs (`pre_requisitos`, `conceitos_chave`, `relacionados`, `etapas`) e **ausência de ciclos** em `pre_requisitos`.

### 5.5 Imagens e mídia

- Imagens de mídia são publicadas pelo **CMS** em `public/media/<sha256>` (servidas cruas pelo Worker) e referenciadas por URL `/media/<sha…>` no conteúdo. O contrato de mídia (tipos, limites, provedores de armazenamento `local`\|`cloudflare_r2`\|`git_public`, `MediaAssetSchema` com `sha256`) vive em `@estudemarxismo/shared/media`. O acervo piloto **ainda não usa** imagens de mídia — não há `public/media/` versionado.
- **OG image e ícones autorais** ficam em `public/og/` e `public/brand/`; fontes self-hosted em `public/fonts/`.
- Prefira ilustrações **SVG ISOTYPE** autorais a imagens de terceiros; se usar imagem de domínio público/Wikimedia, atribua a procedência. Ver [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) §9.3.

---

## 6. Build e qualidade

O gate local replica o que o CI exige ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)):

```bash
npm ci
npm run lint            # ESLint 10 + eslint-plugin-astro + jsx-a11y
npx astro check         # Astro Check + TypeScript 6.0 (valida Content Layer)
npm test                # Vitest (unit + componente, jsdom)
npm run build           # build de produção + Pagefind
npm run test:e2e        # Playwright + @axe-core/playwright (WCAG 2.2 AA)
npx --yes @lhci/cli@0.15.x autorun   # Lighthouse CI
```

Além disso, o CI roda **guards** e auditorias de cadeia de suprimentos:

| Verificação | O que faz | Ref |
| :--- | :--- | :--- |
| **Guard de pin do shared** | Garante que o pin de `@estudemarxismo/shared` é **idêntico** nos dois consumidores (site e CMS). | `scripts/check-shared-pin.mjs`, `ci.yml:37-40` |
| **Guard de instância única de `zod`** | Falha se a árvore resolver **mais de uma** versão de `zod` (`npm ls zod`). | `ci.yml:42-79`, POLITICA §4.1 |
| **Supply-chain audit** | `npm audit --audit-level=high` + `npm audit signatures`. | `ci.yml:81-85` |
| **Lighthouse CI** | Mobile *throttled* (`formFactor: mobile` + `throttlingMethod: simulate`, mediana de 3 runs): **LCP**, **CLS** e **TBT** + scores de Performance/Acessibilidade, com thresholds por URL calibrados no baseline medido. | `lighthouserc.json`, `docs/DEPLOY.md` §6 |

> **Atenção ao `zod`:** a dependência direta de `zod` só é permitida sob a **emenda §4.1** da política, e ela **só vale** enquanto (a) o guard de CI e (b) o `overrides` (`package.json:38-40`, `"zod": "4.6.7"`) existirem. Remover qualquer um dos dois invalida a emenda.

Os **guards de CI** e a política de pinagem/cooldown estão detalhados em [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) §3–§4 — não duplique valores aqui.

---

## 7. Deploy

> **Fonte única da verdade:** [`DEPLOY.md`](./DEPLOY.md). Esta seção é só o mapa; qualquer detalhe de operação, rollback e previews está **lá**.

Fluxo oficial (GitHub Actions → Cloudflare Workers):

```text
push/merge em main
      │
      ▼
CI "Qualidade, Segurança e Testes"   (.github/workflows/ci.yml)
      │  conclusion == 'success', branch == main
      ▼
Deploy — Cloudflare Workers          (.github/workflows/deploy.yml)
      │  checkout no workflow_run.head_sha
      ▼
npx --yes wrangler@4.174.0 deploy → produção
```

- **`deploy.yml`** só roda se `vars.ENABLE_CLOUDFLARE_DEPLOY == 'true'` **e** o CI concluiu com `success` (`deploy.yml:21`). Também aceita `workflow_dispatch` (deploy manual).
- **`preview.yml`** gera URL de preview por PR (`wrangler versions upload`, sem promover produção) e comenta no PR com o marcador `<!-- preview-url -->`; tem **guard anti-fork** (`preview.yml:22`).
- **`cut-release.yml`** corta releases (`v0.y.z`) por tag anotada, com notas automáticas — ver [`CONTRIBUTING.md`](../CONTRIBUTING.md#3-política-de-changelog-e-releases).

**Variables/Secrets necessários** (GitHub → Settings → Secrets and variables → Actions):

| Tipo | Nome | Papel |
| :--- | :--- | :--- |
| Secret | `CLOUDFLARE_API_TOKEN` | Token do Wrangler (`Account: Workers Scripts: Edit`, `Zone: Workers Routes: Edit`). |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | ID da conta Cloudflare do Worker `estudemarxismo`. |
| Secret | `SHARED_PIN_GUARD_TOKEN` | Lê o `package.json` do outro repositório no guard de pin. |
| Secret | `NODE_AUTH_TOKEN` | No CI é o `GITHUB_TOKEN` (`ci.yml:22`); localmente, seu PAT. |
| Variable | `ENABLE_CLOUDFLARE_DEPLOY` | Kill-switch: `true` habilita deploys. |
| Variable | `CF_WEB_ANALYTICS_TOKEN` | Injectado no build como `PUBLIC_CF_WEB_ANALYTICS_TOKEN`. |

**Rollback:** instantâneo via `npx --yes wrangler@4.174.0 rollback` ou pelo dashboard (Workers → `estudemarxismo` → Versions). Detalhes em [`DEPLOY.md`](./DEPLOY.md) §4.

> O guia antigo [`DEPLOY_CLOUDFLARE.md`](./DEPLOY_CLOUDFLARE.md) (Workers Builds) está **descontinuado** para a Seção 1; mantenha-o apenas como referência de domínio/SSL e modo manutenção.

---

## 8. Troubleshooting

| Sintoma | Causa provável | Ação |
| :--- | :--- | :--- |
| `npm install`/`npm ci` falha com **401/403** em `@estudemarxismo/...` | `NODE_AUTH_TOKEN` ausente, expirado ou sem escopo `read:packages` | Recrie o PAT com `read:packages` e reexporte a variável ([§3.2](#32-token-do-registry-npm)). |
| `E404 Not Found - GET …@estudemarxismo%2fshared` | Token sem acesso ao pacote ou pacote não publicado | Confirme que o pacote `@estudemarxismo/shared@1.3.0` existe no GitHub Packages e que o token pertence à org. |
| `astro check` reclama de uma **coleção/entrada** (ex.: "did not match the schema") | Frontmatter fora do contrato Zod | Corrija os campos conforme [§5.3](#53-campos-por-coleção-além-do-bloco-comum); rode `npx astro check` de novo. |
| Teste de integridade falha por **slug inexistente / ciclo em `pre_requisitos`** | Referência a conteúdo não existente ou ciclo | Alinhe `pre_requisitos`/`conteúdos_chave`/`relacionados`/`etapas` com os slugs reais; quebre o ciclo. |
| **Guard POLITICA §4** falha ("mais de uma versão de zod") | Duplicidade de `zod` na árvore | Garanta `"zod": "4.6.7"` + `"overrides": { "zod": "4.6.7" }`; rode `npm ls zod`. |
| **Guard de pin do shared** falha | `@estudemarxismo/shared` divergente entre site e CMS | Alinhe o pin nos dois repositórios (pin exato `x.y.z`, sem `^`/`~`). |
| Build **estoura memória (OOM)** | Build do Astro/Pagefind pesado em runner/curl pequeno | Aumente `NODE_OPTIONS=--max-old-space-size=…` no ambiente do build; evite rodar build paralelo ao `dev`. |
| **Deploy não dispara** após merge em `main` | CI não concluiu com `success`, ou kill-switch desligado | Veja a run do CI em Actions; confirme `ENABLE_CLOUDFLARE_DEPLOY = true` ([`DEPLOY.md`](./DEPLOY.md) §2). |
| **Deploy skipped** no PR | PR de fork (guard anti-fork) — secrets não expostos | Esperado por segurança; valide pelo CI + URL de preview de PRs internos. |
| `Authentication error`/`Account not found` no Wrangler | `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` errados | Rotacione o secret e re-execute a run ([`DEPLOY.md`](./DEPLOY.md) §6). |
| Site publica **versão antiga** | Cache/CDN | Confirme o SHA no log do checkout; aguarde propagação; valide com `curl -sI https://estudemarxismo.com.br`. |

---

## 9. Checklist final (ambiente limpo → produção)

Num ambiente **zerado** (máquina nova, sem `node_modules`), o caminho mínimo para provar que tudo funciona de ponta a ponta:

```bash
# 0. Node na versão certa
node -v                       # deve casar com .node-version (26)

# 1. Token do registry exportado (sessão atual)
export NODE_AUTH_TOKEN="ghp_…"        # PowerShell: $env:NODE_AUTH_TOKEN="ghp_…"

# 2. Clone + instalação reprodutível
git clone https://github.com/estudemarxismo/site.git && cd site
npm ci

# 3. Gates locais (todos devem passar)
npm run lint
npx astro check
npm test
npm run build

# 4. Prever o resultado servido
npm run preview               # abra http://localhost:4321

# 5. (Opcional) E2E + acessibilidade
npm run test:e2e
```

- [ ] Node na versão de `.node-version` e `NODE_AUTH_TOKEN` válido.
- [ ] `npm ci` sem erro de registry.
- [ ] `lint`, `astro check`, `test`, `build` verdes.
- [ ] `preview` mostra a home e a leitura longa (`/estudo/o-capital-a-mercadoria/`).
- [ ] **Deploy de teste:** configurar os secrets/vars de [§7](#7-deploy) e disparar o **Deploy manual** (`workflow_dispatch`) — confirma que o Worker `estudemarxismo` publica. Depois, validar um push em `main` (CI verde → deploy automático).

---

## 10. Referências

Documente-se aqui antes de duplicar informação:

| Documento | Para quê |
| :--- | :--- |
| [`docs/DEPLOY.md`](./DEPLOY.md) | **Modelo oficial de deploy** (fork de verdade), kill-switch, rollback e previews. |
| [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) | Versões LTS/pinagem/cooldown, supply-chain, cadeia de testes, LGPD/GDPR (§5, §7, §8) e **direitos autorais/MIA** (§9). |
| [`docs/PRD_PRODUTO.md`](./PRD_PRODUTO.md) | Requisitos de produto, personas e matriz MVP vs. v2. |
| [`docs/DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) · [`docs/design-tokens.json`](./design-tokens.json) | Identidade visual *Atlas Dialético*, tokens, tipografia e WCAG. |
| [`CONTRIBUTING.md`](../CONTRIBUTING.md) | Guia editorial, estrutura das coleções e política de Changelog/Releases. |
| [`docs/GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md) · [`docs/GUIA_WEBMASTER.md`](./GUIA_WEBMASTER.md) | Passo a passo editorial e de administração. |
| [`docs/CHECKLIST_LANCAMENTO_BETA.md`](./CHECKLIST_LANCAMENTO_BETA.md) | Checklist operacional (Cloudflare, SSL, Analytics, Search Console). |
| [`docs/DEPLOY_CLOUDFLARE.md`](./DEPLOY_CLOUDFLARE.md) | **Descontinuado** para deploy; útil para domínio/SSL e modo manutenção. |
