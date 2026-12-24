# Documentação do portal (`estudemarxismo/site`)

Este diretório reúne a documentação viva do portal público `estudemarxismo.com.br` (**Atlas Dialético**). **Leia os documentos aplicáveis antes de iniciar novas funcionalidades, recursos ou refatorações.**

| Documento | Escopo |
| :--- | :--- |
| [`../AGENTS.md`](../AGENTS.md) | Guia de orientação para agentes de IA: regras do projeto, arquitetura integrada (`cms` + `site`), comandos e fluxo de trabalho. |
| [`PRD_PRODUTO.md`](./PRD_PRODUTO.md) | PRD oficial: personas, matriz MVP (v1) vs. v2, políticas obrigatórias. |
| [`DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md) | Direção visual **Atlas Dialético**: paleta WCAG, tipografia, layouts, motion, tema padrão Papel. |
| [`design-tokens.json`](./design-tokens.json) | **Fonte única** dos design tokens (v2.3.0): cor dos 3 temas, tipografia, espaçamento, raios, motion, breakpoints, a11y. |
| [`UX-RESEARCH-REPORT.md`](./UX-RESEARCH-REPORT.md) | Pesquisa de UX de leitura longa (referência pré-código). |
| [`ARQUITETURA_IMAGENS.md`](./ARQUITETURA_IMAGENS.md) | Consumo de imagens: variantes `avif`/`webp` geradas pelo CMS, `<picture>`, dimensões anti-CLS. |
| [`ARQUITETURA_CODIGO.md`](./ARQUITETURA_CODIGO.md) | Mapa arquitetural do código: estrutura de pastas, fluxo de dados ponta a ponta, módulos de `src/lib/`, ilhas React (props, eventos `estude:*`, atalhos, chaves locais), pipeline de estilos, fluxo editorial, testes/CI, deploy e índice remissivo. |
| [`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) | Versões estáveis/LTS, testes pré-commit, privacidade LGPD/GDPR e curadoria de fontes (Seção 9: direitos autorais/MIA). |
| [`GUIA_ESCRITORES_E_EDITORES.md`](./GUIA_ESCRITORES_E_EDITORES.md) ([PDF](./GUIA_ESCRITORES_E_EDITORES.pdf)) | Passo a passo para escrever e revisar os tipos de conteúdo. |
| [`GUIA_WEBMASTER.md`](./GUIA_WEBMASTER.md) ([PDF](./GUIA_WEBMASTER.pdf)) | Administração de menus, seções, categorias, SEO e deploy. |
| [`DEPLOY.md`](./DEPLOY.md) | Deploy em Cloudflare Workers via GitHub Actions, operação, kill-switch e rollback (§4). |
| [`DEPLOY_CLOUDFLARE.md`](./DEPLOY_CLOUDFLARE.md) | Histórico — **desatualizado** (Workers Builds); o modelo oficial é o `DEPLOY.md` (ADR-0003). |
| [`CHECKLIST_LANCAMENTO_BETA.md`](./CHECKLIST_LANCAMENTO_BETA.md) | Checklist operacional do lançamento soft beta. |
| [`RELATORIO_PESQUISA_ESTUDEMARXISMO.md`](./RELATORIO_PESQUISA_ESTUDEMARXISMO.md) | Relatório de pesquisa e arquitetura inicial (referência histórica). |
| [`RECONSTRUCAO.md`](./RECONSTRUCAO.md) | Guia de reconstrução do site do zero ao deploy. |
| [`HANDOFF.md`](./HANDOFF.md) | Handoff consolidado do projeto. |
| [`handoffs/README.md`](./handoffs/README.md) | Índice dos handoffs de encerramento de fase. |
| `mockups/` | Mockups e capturas de referência. |

## Metodologia v2 — artefatos por etapa (specs · UX · reviews)

Fluxo v2 (Maestro + especialistas): `@arq` escreve a spec → `@ui-ux` detalha o UX (se `area: frontend`) → **GATE 1** (PO aprova) → `@dev` implementa com TDD → `@sec` revisa → `@documentador` → **GATE 2** (merge squash). Todo PR usa o [template de PR](../.github/pull_request_template.md); o [CODEOWNERS](../.github/CODEOWNERS) aponta o revisor.

| Documento | Escopo |
| :--- | :--- |
| [specs/README.md](./specs/README.md) | Especificações de feature (`docs/specs/<feature>.md`): frontmatter, triagem das 5 perguntas de risco, contrato, ciclo de status. |
| [specs/TEMPLATE.md](./specs/TEMPLATE.md) | Template de spec: escopo, contratos/erros, regras, bordas, STRIDE (risco alto), integração, critérios de aceite. |
| [ux/README.md](./ux/README.md) | Documentos de UX (`docs/ux/<feature>.md`) — obrigatórios quando a spec tem `area: frontend`. |
| [ux/TEMPLATE.md](./ux/TEMPLATE.md) | Template de UX em 7 seções: fluxo, Design System, matriz de estados, microcopy, WCAG 2.2 AA, responsividade, riscos. |
| [reviews/README.md](./reviews/README.md) | Reviews do `@sec` (`docs/reviews/<feature>-review.md`): veredito, rodadas, checks determinísticos, LGPD, STRIDE. |
| [reviews/TEMPLATE.md](./reviews/TEMPLATE.md) | Template de review: frontmatter `verdict`/`rounds`/`checks` + seções obrigatórias. |
| [release-paths.txt](./release-paths.txt) | Allowlist de caminhos do GATE 2 para PRs docs-only (`docs/**` + `CHANGELOG.md`) — espelho do CMS. |

> **Decisões estruturais (ADRs):** os ADRs do ecossistema vivem em [`estudemarxismo/cms/docs/adr/`](https://github.com/estudemarxismo/cms/tree/main/docs/adr) (ex.: ADR-0003 = deploy do site via GitHub Actions; ADR-0005 = mídia).
