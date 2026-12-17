# Handoff — Fase 6: Release, Imagens e Documentação Replicável

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 6 — Excelência: código enxuto, performance e documentação replicável` (release versionada, imagens responsivas, documentação de reconstrução replicável e previews de PR protegidos)
- **Período:** 16/12/2026 → 17/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Milestone (GitHub):** `Fase 6 — Excelência: código enxuto, performance e documentação replicável`
  - > Nota: partes de "código enxuto/performance" que o GitHub também agrupou neste milestone (`#38`, `#40`, `#41`, `#42`) estão documentadas no handoff de qualidade: [`HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md`](HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md). Aqui ficam as faces de **release, imagens, documentação e previews**.
- **SHA final (tip da `main` no encerramento):** `e176994`
- **Issues concluídas:** `#46`, `#47`, `#48`, `#49`, `#50`
- **Releases (tags):** `v0.1.0` (tag anotada `4ad6067` → commit `c58177c`), `v0.1.1` (tag anotada `67f1818` → commit `337bef4`)
- **Commits de referência:** `0868997`, `2d4aa63`, `c58177c`, `6580cac`, `337bef4`, `85b6462`, `8c11ce3`, `e850a25`, `520cb4e`
- **Handoffs anteriores consultados:**
  - [`HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md`](HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md)
  - [`HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md`](HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md)

---

## 1. Inventário de Entregáveis Concluídos (issue → SHA → evidência)

| Issue | Título | SHA(s) | Evidência | Arquivos-chave |
| :--- | :--- | :--- | :--- | :--- |
| `#46` | [Docs] Guia de Reconstrução do Site (zero → deploy) | `e850a25` | CI `49952247820` (deploy `520cb4e`) inclui o commit; doc linkado no `README.md` | [`docs/RECONSTRUCAO.md`](../RECONSTRUCAO.md) (novo, 410 linhas), [`README.md`](../../README.md) |
| `#47` | [Perf] Imagens otimizadas (webp/avif) + CWV budgets | `520cb4e` (+ `0868997`, `2d4aa63`) | CI `49950957486` / deploy `49952247820` | [`src/components/mdx/ContentImage.astro`](../../src/components/mdx/ContentImage.astro), [`src/lib/responsive-image.ts`](../../src/lib/responsive-image.ts), [`docs/ARQUITETURA_IMAGENS.md`](../ARQUITETURA_IMAGENS.md) |
| `#48` | [Docs] `CHANGELOG.md` curado + Releases com notas automáticas + workflow `cut-release` | `c58177c`, `6580cac`, `337bef4` (+ merge `85b6462`) | Runs de release `49855420226` (`v0.1.0`) e `49857126148` (`v0.1.1`) | [`CHANGELOG.md`](../../CHANGELOG.md), [`.github/workflows/cut-release.yml`](../../.github/workflows/cut-release.yml), [`scripts/gen-release-notes.sh`](../../scripts/gen-release-notes.sh) |
| `#49` | Notas de release a partir dos commits (`--notes-file`) em vez de `--generate-notes` | merge `85b6462` (branch `ci/release-notes-from-commits`) | Release `v0.1.1` com corpo real (ver §2) | [`scripts/gen-release-notes.sh`](../../scripts/gen-release-notes.sh), [`.github/workflows/cut-release.yml`](../../.github/workflows/cut-release.yml), [`.gitattributes`](../../.gitattributes) |
| `#50` | [Security] Previews de PR acessíveis por link público → proteger com Cloudflare Access | `8c11ce3` (docs) + config dashboard | Preview anônimo **302** → login Access; produção **200** (ver §3) | [`docs/DEPLOY.md`](../DEPLOY.md) §5 |

### `#46` — Guia de Reconstrução do Site (`e850a25`)

[`docs/RECONSTRUCAO.md`](../RECONSTRUCAO.md) dá a um dev que nunca viu o projeto o caminho completo **do zero ao deploy**: setup local, estrutura de conteúdo (collections/Zod), build + indexação Pagefind, deploy em Cloudflare Workers (static assets), variáveis/secrets e previews. Segue o princípio de **linkar em vez de duplicar** (ver §10 do próprio guia).

### `#47` — Imagens responsivas + budgets de CWV (`520cb4e`)

- [`src/components/mdx/ContentImage.astro`](../../src/components/mdx/ContentImage.astro) passa a emitir `<picture>` com variantes **`avif`/`webp`** e **dimensões explícitas** (`width`/`height` → evita CLS). O helper [`src/lib/responsive-image.ts`](../../src/lib/responsive-image.ts) resolve as variantes (`resolveResponsiveSources`, `variantSrc`, `hasResponsiveVariants`) para URL local/inline/remota. Arquitetura em [`docs/ARQUITETURA_IMAGENS.md`](../ARQUITETURA_IMAGENS.md).
- **CWV budgets:** os budgets de Core Web Vitals fecham o escopo deixado em aberto pela `#40` (Fase 5.6) — o **piso de regressão** do CI (`#40`) permanece, e a meta do PRD fica ratificada por URL em [`lighthouserc.json`](../../lighthouserc.json) (ver `docs/DEPLOY.md` §6). A **A/B** do enunciado ("variantes") corresponde a: **A** = pipeline de imagem `<picture>` (`520cb4e`); **B** = modelo de deploy/preview documentado e unificado (`0868997` + `2d4aa63`), ambos sob a `#47`.
- O deploy foi unificado como **GitHub Actions** (não mais Workers Builds) e o `wrangler` pinado em `4.174.0` (`0868997`); o preview de PR por `wrangler versions upload` com URL comentada no PR (`2d4aa63`).

### `#48` / `#49` — Changelog, Releases e notas a partir dos commits

- [`CHANGELOG.md`](../../CHANGELOG.md) (Keep a Changelog) com histórico retroativo por fases + seção `[Unreleased]`; política de releases documentada em [`CONTRIBUTING.md`](../../CONTRIBUTING.md) e [`README.md`](../../README.md).
- [`.github/workflows/cut-release.yml`](../../.github/workflows/cut-release.yml) (`workflow_dispatch` com input `bump: patch|minor`, actions pinadas por SHA, guard de tag inexistente) cria **tag anotada + Release**.
- A `v0.1.0` validou o workflow, mas as notas saíram **vazias**: `gh release create --generate-notes` monta o corpo a partir de **PRs mergeados**, e este repositório usa **commits diretos em `main` (0 PRs)**. A `#49` (`85b6462`) trocou o mecanismo por [`scripts/gen-release-notes.sh`](../../scripts/gen-release-notes.sh) — gerador **determinístico** (só depende de `git log`, Conventional Commits agrupados por tipo, sem dependência externa de supply chain), publicado via `--notes-file`. O `.gitattributes` normaliza `*.sh` para LF.

---

## 2. Releases (v0.1.0 → v0.1.1)

| Release | Tag (objeto) → commit | Run | Notas |
| :--- | :--- | :--- | :--- |
| [v0.1.0](https://github.com/estudemarxismo/site/releases/tag/v0.1.0) | `4ad6067` → `c58177c` | `49855420226` (main, `success`) | **65 commits · 8 seções** — mas o corpo saiu vazio na 1ª tentativa de `--generate-notes` (ver §1, `#49`) |
| [v0.1.1](https://github.com/estudemarxismo/site/releases/tag/v0.1.1) | `67f1818` → `337bef4` | `49857126148` (branch `ci/release-notes-from-commits`, `success`) | **2 commits** com corpo real (Documentação + CI/CD & Deploy), provando o `--notes-file` |

**Corpo real da `v0.1.1`** (gerado por `gen-release-notes.sh`):

```text
> Notas geradas automaticamente a partir dos commits reais (Conventional Commits)
> do intervalo v0.1.0..HEAD. 2 commits · repositório `estudemarxismo/site`.

### Documentação (1)
- **changelog**: documenta notas de release a partir dos commits (`337bef4`)

### CI/CD & Deploy (1)
- **release**: gera notas de release dos commits reais (--notes-file) no cut-release (`6580cac`)

**Full Changelog**: https://github.com/estudemarxismo/site/compare/v0.1.0...v0.1.1
```

- **Versão publicada exibida no rodapé:** o build injeta `PUBLIC_APP_VERSION` (de `package.json`, hoje `0.1.0` — [`package.json:3`](../../package.json)), `PUBLIC_COMMIT_SHA` e `PUBLIC_BUILT_AT` em **build time** (`app-version.ts` → `SiteFooter.astro`); o rótulo curto vira link para o commit. Ver [`docs/DEPLOY.md`](../DEPLOY.md) §3.1.

---

## 3. Previews de PR protegidos por Cloudflare Access (`#50`)

**Antes:** o preview de PR (`2d4aa63`, `.github/workflows/preview.yml`) publica cada PR como *version URL* em `https://<version>-estudemarxismo.pspontes.workers.dev`, **acessível por link** (unlisted, não secreto), enquanto a versão existir. Como PRs do CMS carregam **rascunhos não publicados**, o risco era exposição de conteúdo em revisão.

**Política documentada (`8c11ce3`, [`docs/DEPLOY.md`](../DEPLOY.md) §5):** classificação *unlisted*, `noindex` automático da Cloudflare nas version URLs, guard anti-fork, sem promoção a produção, regra editorial (preview = QA de layout, não canal de aprovação).

**Implementação (17/12/2026):** **Cloudflare Access a nível de Worker** no modo **"Previews only"** (Zero Trust → Worker `estudemarxismo`), cobrindo os *version URLs* (`workers.dev`) **sem** afetar produção. Decisão do dono no dashboard (o `workers.dev` **não** suporta Access por hostname; o modelo Worker-level foi habilitado pela Cloudflare e resolve o caso).

**Evidência verificada de forma independente (requisição anônima, sem credenciais):**

- Preview (version URL): `https://099ea8bc-estudemarxismo.pspontes.workers.dev/` → **HTTP 302 Found**, `Location: https://estudemarxismo.cloudflareaccess.com/cdn-cgi/access/login/...` → **login obrigatório** do Cloudflare Access.
- Produção `https://estudemarxismo.com.br/` → **HTTP 200** (pública, preservada).
- Escopo **"Previews only"** (não afeta produção); version URLs expiram em ~30 dias (cleanup automático).

> Observação operacional: a `.github/workflows/preview.yml` continua publicando a versão via `wrangler versions upload` e comentando a URL no PR — o Access é o que passa a exigir login a quem abrir o link.

---

## 4. Decisões Consolidadas (registro ADR-estilo)

> ADRs canônicos vivem no repositório **CMS** (ex.: `adr-0003` — modelo de deploy GitHub Actions; `adr-0005` — evolução de imagem `sharp` → avif/webp + dimensões). Abaixo, as decisões desta fase derivadas de commits/docs reais.

- **D6-1 — Notas de release a partir dos commits reais.** `--generate-notes` (baseado em PRs) sai vazio em repo de commits diretos → usar `gen-release-notes.sh` + `--notes-file`, determinístico e sem dependência externa. *Fonte:* [`.github/workflows/cut-release.yml`](../../.github/workflows/cut-release.yml), `#49`.
- **D6-2 — Release só manual.** O `cut-release` nunca roda em `push` (guard `workflow_dispatch`), tag anotada + `permissions: contents: write` + `concurrency`. *Fonte:* [`.github/workflows/cut-release.yml`](../../.github/workflows/cut-release.yml).
- **D6-3 — Imagem responsiva sem CLS.** `<picture>` com `avif`/`webp` + dimensões explícitas resolvidas por helper client-safe. *Fonte:* [`src/lib/responsive-image.ts`](../../src/lib/responsive-image.ts), [`docs/ARQUITETURA_IMAGENS.md`](../ARQUITETURA_IMAGENS.md).
- **D6-4 — Previews "unlisted" por padrão, Access quando possível.** Até o Access, previews são *unlisted* (não secretos), com `noindex` e guard anti-fork; a proteção definitiva é **Worker-level Access "Previews only"**. *Fonte:* [`docs/DEPLOY.md`](../DEPLOY.md) §5, `#50`.
- **D6-5 — Deploy unificado em GitHub Actions.** Workers Builds descontinuado; deploy/preview via Actions, `wrangler` pinado. *Fonte:* [`docs/DEPLOY.md`](../DEPLOY.md) §1, `0868997`/`2d4aa63`.

---

## 5. Lições Aprendidas na Fase 6

1. **`--generate-notes` não serve repositórios de commits diretos.** Em vez de exigir PRs ou adotar action de terceiros (`git-cliff`), o gerador próprio (só `git log`) resolveu sem nova dependência de supply chain.
2. **Release precisa de prova *de verdade*.** A `v0.1.0` "funcionou" mas com corpo vazio — só ficou confiável quando a `v0.1.1` gerou o corpo dos commits a partir do workflow real.
3. **Preview de PR é vetor de vazamento de rascunho.** Tratar como confidencial-de-time e fechar com Access (login) é o estado final; `noindex` + guard anti-fork são mitigações, não a solução.

---

## 6. Como Verificar (reprodutível)

Pré-requisitos: `npm install` (Node `.node-version = 26`). Suite padrão:

```bash
npm run lint       # ESLint + Astro + jsx-a11y
npm run check      # astro check
npm test           # Vitest
npm run build      # build estático + Pagefind
npm run test:e2e   # Playwright + axe-core
```

Pontos específicos desta fase:

- **Imagens responsivas (`#47`):** `npm test -- tests/unit/responsive-image.test.ts tests/unit/content-image.test.ts`; inspecione o `<picture>` renderizado em uma página de `/estudo/` e `/analises/`.
- **Releases / notas (`#48`/`#49`):** `gh release view v0.1.0 -R estudemarxismo/site` e `gh release view v0.1.1 -R estudemarxismo/site` (corpos) e `git tag -l v*`; gerador isolado: `bash scripts/gen-release-notes.sh v0.1.0 v0.1.1 /tmp/out.md estudemarxismo/site`.
- **Preview protegido (`#50`):** requisição anônima à *version URL* de um preview deve devolver **302** para `estudemarxismo.cloudflareaccess.com/...`; produção `curl -sI https://estudemarxismo.com.br/` deve devolver **200**.
- **Guia de reconstrução (`#46`):** siga [`docs/RECONSTRUCAO.md`](../RECONSTRUCAO.md) do setup local ao deploy em ambiente limpo.
- **Produção:** <https://estudemarxismo.com.br>.

---

## 7. Pendências / Backlog (aberto)

- **`#28`** — `[Futuro]` Atalho `destacar_na_timeline` no frontmatter de textos. *(aberta)*
- **`#29`** — `[Futuro]` Documentação técnica completa da arquitetura e do código-fonte. *(aberta; parcialmente endereçada por `docs/RECONSTRUCAO.md`)*
- Tradução `/es/` e `/en/` usando a estrutura i18n já preparada; ampliação do acervo editorial (sessões com leitores piloto).
- Infra de CMS (fora deste repo): `estudemarxismo/cms`.
