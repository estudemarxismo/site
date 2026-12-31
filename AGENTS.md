# AGENTS.md — Estude Marxismo · Site (`estudemarxismo/site`)

Regras para qualquer agente de IA (Hermes, Claude Code, Codex, Cursor, Copilot ou chat assistido) que atue neste repositório. **Metodologia v2**, adotada em 20/12/2026 (plano de adequação v2, decisões D2–D11). Este documento substitui integralmente a versão anterior do `AGENTS.md`.

## 1. Ecossistema

O **Estude Marxismo** (`estudemarxismo.com.br`) é uma plataforma educacional livre, gratuita, sem anúncios, sob licença **CC BY-SA 4.0** e em PT-BR. A organização [`github.com/estudemarxismo`](https://github.com/estudemarxismo) tem **três repositórios**:

| Repositório | Domínio | Stack | Deploy |
| :--- | :--- | :--- | :--- |
| `estudemarxismo/site` (este) | portal público (`estudemarxismo.com.br`) | Astro 7.4, React 19 (islands), Tailwind CSS 4, TypeScript 6, Pagefind | Cloudflare Workers (Static Assets) |
| `estudemarxismo/cms` | painel editorial e administrativo (`central.estudemarxismo.com.br`) | monorepo npm workspaces: `apps/api` (Node 24/26, Hono, `node:sqlite`, Drizzle, Zod) + `apps/web` (React 19, Vite, Tailwind CSS 4) | Docker/Coolify + Cloudflare Tunnel + Cloudflare Access (Zero Trust) |
| `estudemarxismo/schemas` | pacote `@estudemarxismo/shared`: schemas Zod e contratos de API compartilhados | TypeScript, Zod `peerDependency` 4.6.7, Vitest | GitHub Packages (`npm.pkg.github.com`) |

Os demais repositórios do ecossistema têm o próprio `AGENTS.md`; no workspace local, o `AGENTS.md` da raiz aponta para os três.

### Contrato entre repos — por versão publicada

- `@estudemarxismo/shared` é a **fonte única** de schemas de conteúdo, papéis (`escritor`, `revisor`, `webmaster`), tipos de mídia e contratos de API. Cópia de schema em consumidor é proibida.
- Mudança de contrato **começa em `estudemarxismo/schemas`**: PR → review → release (`vX.Y.Z` em tag anotada no SHA aprovado da `main` → `release.yml` → GitHub Packages) → bump do pin **exato** neste `package.json` (e em `cms/apps/api` + `cms/apps/web`) dentro do range revisado.
- O ledger canônico das versões publicadas (versão → tag → SHA → issue) é `RELEASES.md` no repositório `schemas`; o pin vigente está neste `package.json`.
- Guard: `scripts/check-shared-pin.mjs` (CI) compara os pins dos dois consumidores e falha em drift.
- Como o conteúdo chega aqui: o CMS serializa o rascunho, cria um `git worktree` isolado do clone local deste repo e abre/atualiza um **PR via GitHub App**; o merge do PR no `site` dispara o deploy.
- Os contratos de conteúdo do portal (frontmatter MDX, `src/data/navigation.ts`, `footer.ts`, FAQ/categorias) são validados no build por Zod; alteração de formato é mudança de contrato cross-repo e exige spec + review dos dois lados.

### Leitura mínima (documentação viva)

- [docs/PRD_PRODUTO.md](./docs/PRD_PRODUTO.md) — requisitos de produto e público-alvo.
- [docs/DESIGN_DIRECTION.md](./docs/DESIGN_DIRECTION.md) e [docs/design-tokens.json](./docs/design-tokens.json) — identidade *Atlas Dialético* (3 temas; tokens WCAG 2.2 AA).
- [docs/POLITICA_VERSOES_SEGURANCA.md](./docs/POLITICA_VERSOES_SEGURANCA.md) — política de versões/pinagem e **Seção 9 (direitos autorais — Lei nº 9.610/1998 e MIA)**.
- [docs/UX-RESEARCH-REPORT.md](./docs/UX-RESEARCH-REPORT.md) — pesquisa de UX e checklist de acessibilidade.
- [docs/DEPLOY.md](./docs/DEPLOY.md) — deploy (Cloudflare Workers), envs e operação.
- [docs/GUIA_WEBMASTER.md](./docs/GUIA_WEBMASTER.md) e [docs/GUIA_ESCRITORES_E_EDITORES.md](./docs/GUIA_ESCRITORES_E_EDITORES.md) — guias de operação editorial.
- [CONTRIBUTING.md](./CONTRIBUTING.md) — coleções de `src/content/` e regras editoriais.
- [docs/RECONSTRUCAO.md](./docs/RECONSTRUCAO.md) — reconstrução do portal do zero ao deploy.

## 2. Roster e pipeline

**@maestro** (orquestrador, não executa) e cinco especialistas:

| Perfil | Entrega | Artefato |
| :--- | :--- | :--- |
| `@arq` | spec técnica, contrato; ADR (no repo `cms`) | `docs/specs/<feature>.md`; ADR em `estudemarxismo-cms/docs/adr/` |
| `@ui-ux` | UX da feature (se `area: frontend`) e Design System | `docs/ux/<feature>.md` |
| `@dev` | implementação com TDD | código + testes no mesmo PR |
| `@sec` | review independente (AppSec + QA) | `docs/reviews/<feature>-review.md` |
| `@documentador` | documentos e release (README, `.env.example`, CHANGELOG, status de ADR, Autodoc) | commits `docs(...)` |
| `@infra` | CI/CD, segredos, governança do GitHub | workflows, settings, runbooks de infra |

Perfis extintos: `fe`, `be`, `tl`, `pm`, `qa` (QA absorvido pelo `@sec`).

Pipeline, nesta ordem:

```text
@arq (spec; ADR se decisão global, no repo cms)
  → @ui-ux (docs/ux, se area: frontend)
  → GATE 1 (PO aprova spec + UX)
  → @dev (TDD: RED → GREEN → REFACTOR)
  → @sec (docs/reviews/<feature>-review.md; veredito APROVADO/REPROVADO)
  → @documentador (docs sincronizadas, Autodoc, CHANGELOG)
  → GATE 2 (PO autoriza; merge squash do PR)
```

O `@documentador` entra **depois** do `@sec` aprovar e **antes** do GATE 2, e só altera arquivos de documentação.

## 3. Gates

### G0 — Plano

Antes de qualquer ação relevante (feature, refactor amplo, mudança de processo/infra, comando destrutivo), apresente um plano curto — passos, riscos, mitigação — e aguarde aprovação do PO. Nada destrutivo (apagar arquivos, `reset`, force-push, migração destrutiva) sem confirmação explícita.

### GATE 1 — Spec + UX

- Entrada: `docs/specs/<feature>.md` com frontmatter completo (`feature`, `status`, `area`, `risco_provisorio`, `risco_efetivo`, `triagem.*`, `contrato`, `adr`, `issue`, `branch`, `data`) e triagem das cinco perguntas: **muda auth? trata PII/menor? muda contrato cross-repo? mexe em dinheiro? migração destrutiva?** Qualquer `true` ⇒ `risco_provisorio: alto` ⇒ STRIDE completo.
- Se `area: frontend`: `docs/ux/<feature>.md` aprovado junto com a spec.
- Efeito: `status: draft → aprovado` (escopo congelado). Sem GATE 1 não começa código de produção.
- Escopo mudou depois de aprovado? A spec volta para `draft`, com nova rodada no GATE 1.

### GATE 2 — Review + merge squash

- Entrada: `docs/reviews/<feature>-review.md` com `verdict: APROVADO` (`bloqueante: 0`, `alto: 0`, nenhum check `FAIL`), `range` congelado `<base>..<head>` em SHAs completos e checks determinísticos colados (comando · versão · exit code · contagem · SHA): testes, lint, **Semgrep, Trivy, Gitleaks**. Check ainda não instrumentado no repo é registrado como `N/A — não instrumentado (card t_XXXXXXXX)`; nunca `PASS` inventado.
- `[BLOQUEANTE]` e `[ALTO]` sempre voltam ao `@dev`; `[MÉDIO]` e `[SUGESTÃO]` só viram pendência com id de card. Segredo em claro é `[BLOQUEANTE]` independente do risco (rotação + card `@infra`). **Circuit Breaker:** três rodadas `REPROVADO` na mesma feature ⇒ escala ao PO.
- `risco_efetivo: alto` ⇒ seção STRIDE completa no review; o checklist LGPD (7 itens, com `N/A` explícito) é sempre preenchido.
- PR: branch `feat/issue-<N>-<slug>` (correção: `fix/issue-<N>-<slug>`), corpo pelo `.github/pull_request_template.md`, linha `Closes #N`, revisão do `@sec` no range revisado.
- Merge: **squash-only**, autorizado pelo PO. Este repositório é **público** e a `main` está protegida pelo ruleset `protege-main` **ativo** (`enforcement: active`, alvo `~DEFAULT_BRANCH`): PR obrigatório, deleção de branch e force-push bloqueados. Checks obrigatórios: `Qualidade & Segurança`, `E2E & A11y (shard 1/2)`, `E2E & A11y (shard 2/2)`, `Lighthouse CI (mobile)`, `Gitleaks (secret scan)`, `Semgrep (SAST — fail-on ERROR)`, `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)`. O ruleset **não exige revisor aprovador** (`required_approving_review_count: 0`) e aceita merge, squash e rebase, então o squash e a revisão do `@sec` continuam sendo regra **procedural** do GATE 2 — o que o GitHub impõe é PR + checks verdes. Bypass (`always`): `OrganizationAdmin`. Irmãos: `estudemarxismo/schemas` tem o mesmo ruleset ativo (5 checks exigidos: `verify`, `docs`, `Gitleaks (secret scan)`, `Semgrep (SAST — fail-on ERROR)`, `Trivy (fs — vuln,secret,misconfig · fail CRITICAL/HIGH)`); `estudemarxismo/cms` também é **público** e tem `protege-main` ativo com 6 checks exigidos (inclui Semgrep, Trivy e Gitleaks) — a lista de checks exigidos difere por repositório.
- Provas do GATE 2: allowlist `docs/release-paths.txt` (PR com todos os arquivos dentro dela é docs-only e segue o GATE 2 reduzido, só com lint de Markdown — `AGENTS.md` e `README.md` da raiz estão **fora** da allowlist); identidade de árvore para o squash; tag anotada no SHA aprovado (release); cross-repo = 2 reviews (produtor e consumidor) e pin no range revisado.
- Alterações triviais (`docs`, `chore`, `ci`, `test`, `style`) dispensam spec, mas ainda passam por branch + PR + checks. **Hotfix de incidente:** registra a linha no `CHANGELOG.md` na hora e gera a retro-spec (`status: implementado`) em seguida.

## 4. Artefatos obrigatórios por etapa

| Etapa | Artefato | Onde | Obrigatório quando |
| :--- | :--- | :--- | :--- |
| `@arq` | spec | `docs/specs/<feature>.md` (`docs/specs/TEMPLATE.md`, seções 1–10) | toda feature; retro-spec com `status: implementado` e evidência `path:line` |
| `@arq` | ADR | `estudemarxismo-cms/docs/adr/adr-NNNN-<slug>.md` (os ADRs do ecossistema vivem no repo `cms`) | decisão global/estrutural; a spec referencia pelo número em `adr` (ex.: `[adr-0003]`) |
| `@ui-ux` | documento de UX | `docs/ux/<feature>.md` (`docs/ux/TEMPLATE.md`, 7 seções) | `area: frontend` |
| `@dev` | código + testes | `src/**`, `tests/**`, no mesmo PR | toda entrega (TDD) |
| `@sec` | review | `docs/reviews/<feature>-review.md` (`docs/reviews/TEMPLATE.md`) | todo PR que não é docs-only |
| `@documentador` | docs sincronizadas | `README.md`, `.env.example`, `CHANGELOG.md`, contratos de conteúdo, build do Autodoc | depois do `@sec` APROVADO, antes do GATE 2 |
| `@infra` | governança | `.github/CODEOWNERS`, `.github/pull_request_template.md`, `docs/release-paths.txt`, workflows | mudança de processo, CI ou segredo |

- **`.env.example`** mantém paridade bidirecional com o código: toda variável lida está presente; toda chave presente é reconhecida pelo código. Segredo entra vazio, com comentário de onde obter; variável não sensível entra com o default real. `PUBLIC_APP_VERSION`, `PUBLIC_COMMIT_SHA` e `PUBLIC_BUILT_AT` são derivados no workflow de deploy — não se configuram no `.env`.
- **`CHANGELOG.md`** segue Keep a Changelog: entradas em `[Unreleased]` durante o desenvolvimento, classificadas em `Adicionado`, `Alterado`, `Corrigido`, `Segurança`; a seção da versão é fechada no commit da release.
- **Autodoc:** build do TypeDoc sem warnings de símbolo público não documentado nem link quebrado (D9; baseline versionado).

## 5. Guardrails herdados

1. **Fonte única.** Schema e contrato compartilhado vivem só em `estudemarxismo/schemas`; o pacote chega aqui por versão publicada + pin exato no `package.json`. Cópia local de schema do shared é proibida.
2. **ADR imutável.** ADR aprovado (em `estudemarxismo-cms/docs/adr/`) não é editado. Mudança de rumo gera **novo** ADR (`Superseded by adr-NNNN`), com rastreabilidade nas três pontas: ADR antigo `superseded-by:`, ADR novo `supersedes:`, lista `adr:` da spec terminando no novo.
3. **Semver por release (D5).** A versão é bumpada por release/issue, não a cada commit: `feat` → minor, `fix` → patch, breaking → major (em `0.x`, minor); `docs`, `chore`, `ci`, `test`, `style` não bumpam.
4. **Higiene de git.** Nunca `git add -A` (ou `git add .`) — stage explícito por arquivo; nunca `--no-verify`; nunca `push --force` (histórico publicado não se reescreve). Commits em Conventional Commits, em pt-BR, referenciando a issue (`(#N)` ou `Closes #N`).
5. **Nada deletado sem confirmação.** Não remover arquivo, pasta, conteúdo, funcionalidade ou dado sem confirmação explícita do PO; histórico vai para `docs/_archive/` quando o PO autorizar; backup antes de mudança destrutiva.
6. **Escopo.** Não alterar código ou conteúdo fora da issue/spec; não remover funcionalidade existente sem pedido explícito.
7. **Segredos.** Token, chave ou segredo nunca em código, log, `.env.example` ou URL; `.npmrc` usa `${NODE_AUTH_TOKEN}`. Segredo encontrado é `[BLOQUEANTE]` (rotação + card `@infra`).
8. **Estáveis/LTS.** Só versões estáveis/LTS (nunca alpha/beta/RC/canary); pin exato (`save-exact=true`, `engine-strict=true`); `zod` 4.6.7 exato.
9. **Docs vivas.** Toda decisão global (arquitetura, conteúdo, UX/UI, padrão de componente, processo) vira spec, ADR (no `cms`) ou doc neste repositório — nunca fica só no chat.
10. **Direitos autorais (Lei nº 9.610/1998 e MIA).** Texto integral só em domínio público ou `CC BY-SA` do MIA, com atribuição completa (`fonte_nome`, `fonte_url`, `tradutores`, `transcritores_mia`, `licenca`, `revisao_direitos_autorais: true`); obra sob copyright de terceiros entra apenas como guia autoral (`tipo: 'guia'`). Ver Seção 9 de [docs/POLITICA_VERSOES_SEGURANCA.md](./docs/POLITICA_VERSOES_SEGURANCA.md).
11. **Privacidade e acessibilidade.** Zero cookies e zero requisições a terceiros (ferramentas de estudo 100% locais); WCAG 2.2 AA nos três temas (axe-core, teclado, reflow 200%, `prefers-reduced-motion`); headers de segurança em `public/_headers` (CSP, HSTS, X-Frame-Options, Permissions-Policy).
12. **Conteúdo e Design System.** Coleções em `src/content/` validadas por Zod no build (`textos`/`analises` `.mdx`, `glossario` `.md`, `trilhas`/`timeline` `.json`); tokens de `docs/design-tokens.json` (v2.3.0) sincronizados manualmente com `src/styles/global.css`. O `@ui-ux` aprova mudança de padrão; o `@dev` não inventa microcopy.
13. **Limites de busca do worker.** O worker trabalha dentro do seu workspace/repo; se um arquivo não estiver lá, leia do **caminho canônico** do repositório (`C:/Users/pspon/Desktop/20-Areas/Dev-Workspace/estudemarxismo/estudemarxismo-site`). **Jamais** varrer `~`, `C:/Users/pspon`, `Desktop`, `Documents` ou `OneDrive` — um `find`/`ls -R` no home dispara downloads do OneDrive no laptop do PO. Não achou? Pare e reporte no card — não explore o disco. Todo card cita o caminho absoluto do repo no body.

## 6. Comandos (este repo)

Node conforme `.node-version` (`engines`: `^24.11.0 || ^26.0.0`). `npm ci` exige `NODE_AUTH_TOKEN` com `read:packages` (registry `@estudemarxismo` no GitHub Packages).

```bash
npm ci
npm run lint      # eslint (eslint-plugin-astro + jsx-a11y)
npm run check     # astro check
npm run test      # vitest run (tests/unit)
npm run build     # astro build && pagefind --site dist && prune-pagefind-ui
npm run test:e2e  # Playwright + axe-core (tests/e2e)
```

Dev local: `npm run dev` (servidor Astro), `npm run preview` (pré-visualização do `dist/`). O CI também roda `npm audit --audit-level=high`, `npm audit signatures`, Lighthouse CI mobile (`lighthouserc.json`) e o guard `scripts/check-shared-pin.mjs`.

```text
src/components/  componentes Astro e islands React (src/components/islands/)
src/content/     coleções editoriais: textos/, analises/, glossario/, trilhas/, timeline/ (pt-br/)
src/data/        dados estruturais: navigation.ts, footer.ts, sections.ts, glossary.ts, tracks.ts
src/lib/         schemas Zod de conteúdo (content-schemas.ts), grafo, busca, temas
src/pages/       rotas Astro
src/styles/      global.css (tokens + temas)
tests/           unit/ (Vitest) e e2e/ (Playwright + axe-core)
docs/            documentação viva: README, specs/, ux/, reviews/, mockups/, handoffs/
scripts/         guard de pin, prune do Pagefind UI, geração dos guias em PDF
```

## 7. Kanban e GitHub

- **GitHub Project #1:** [orgs/estudemarxismo/projects/1](https://github.com/orgs/estudemarxismo/projects/1). Colunas: `Backlog`, `Todo`, `In Progress`, `Blocked`, `In Review`, `Done`.
- **IDs mudam.** Os identificadores do ProjectV2 (`projectId`, `fieldId`, `singleSelectOptionId`) são recriados quando o campo Status é editado — **nunca hard-code**. Resolva **por nome** na hora:

```bash
gh project field-list 1 --owner estudemarxismo --format json \
  | jq -r '.fields[] | select(.name=="Status") | .options[] | "\(.name)=\(.id)"'
```

- Issues e comentários:

```bash
gh issue list -R estudemarxismo/site --state open
gh issue view <N> -R estudemarxismo/site --comments
gh issue comment <N> -R estudemarxismo/site --body "..."
```

- Toda entrega está ligada a uma issue (`Closes #N` no PR) e ao card do Kanban dos agentes (`t_XXXXXXXX`).

## 8. Definition of Done v2

- [ ] Spec `docs/specs/<feature>.md` aprovada no GATE 1 (ou `implementado` em retro-spec) e, se `area: frontend`, `docs/ux/<feature>.md` aprovado.
- [ ] Review `docs/reviews/<feature>-review.md` com `verdict: APROVADO` (bloqueante = 0, alto = 0, nenhum check `FAIL`), `range` congelado e checks determinísticos colados; STRIDE se `risco_efetivo: alto`; LGPD (7 itens) preenchida.
- [ ] ADR em status terminal no repo `cms` (quando houver decisão global), referenciado no `adr` da spec.
- [ ] Testes novos ou atualizados no mesmo PR; `lint`, `check`, `test`, `build` verdes; E2E + axe quando a mudança tocar UI/navegação; Lighthouse sem regressão.
- [ ] `CHANGELOG.md` com a entrada em `[Unreleased]` (Adicionado/Alterado/Corrigido/Segurança) — `version` bumpada no commit da release, não a cada commit.
- [ ] `.env.example` em paridade bidirecional com o código (toda env lida presente; toda chave reconhecida; segredo vazio).
- [ ] Docs afetadas sincronizadas (README, `docs/`), diagramas Mermaid quando houver fluxo/estado, e build do Autodoc sem warning novo.
- [ ] Contrato cross-repo: release publicado em `schemas` (tag anotada no SHA aprovado) + pin exato no `package.json` — ou `N/A`.
- [ ] PR com `Closes #N`, template preenchido e revisão do `@sec` no range; merge **squash** autorizado pelo PO (GATE 2).
- [ ] Nada fora de escopo; nenhum segredo; nenhum arquivo deletado sem confirmação do PO.
