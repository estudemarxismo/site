# Handoffs — estudemarxismo.com.br (`site`)

Índice dos documentos de encerramento de fase do portal público
[`estudemarxismo/site`](https://github.com/estudemarxismo/site).

> Cada handoff registra, para a fase correspondente: escopo **issue → SHA → evidência**,
> decisões consolidadas, operações de infraestrutura, pendências e **como verificar** localmente.
> As referências (SHAs, issues, `path:line`) são verificáveis no histórico do Git e no GitHub.

## Construção original (pré-auditoria)

| Fase | Handoff |
| :--- | :--- |
| Fase 1 — Fundação Técnica & Design System | [`HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](HANDOFF_FASE_1_FUNDACAO_TECNICA.md) |
| Fase 1.5 — Design UI em Figma / FigCraft | [`HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md) |
| Fase 2 — Core Visual Atlas Dialético & Leitura | [`HANDOFF_FASE_2_CORE_VISUAL.md`](HANDOFF_FASE_2_CORE_VISUAL.md) |
| Fase 3 — Conteúdo, Ferramentas & Busca | [`HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md`](HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md) |
| Fase 4 — Qualidade & Lançamento Beta | [`HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md`](HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md) |

## Fases auditadas (pós-soft-beta)

| Fase | Handoff | SHA final |
| :--- | :--- | :--- |
| Fase 5 — Auditoria de Qualidade | [`HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md`](HANDOFF_FASE_5_AUDITORIA_QUALIDADE.md) | `e176994` |
| Fase 6 — Release, Imagens & Documentação | [`HANDOFF_FASE_6_RELEASE_E_IMAGENS.md`](HANDOFF_FASE_6_RELEASE_E_IMAGENS.md) | `e176994` |

> A **Fase 5** cobre a auditoria de qualidade (issues `#34`–`#43` + o incidente P0 da CSP × WASM do
> Pagefind) e a **Fase 6** cobre release versionada (`v0.1.0`/`v0.1.1`), imagens responsivas,
> documentação de reconstrução e previews de PR protegidos por Cloudflare Access (`#46`, `#47`,
> `#48`, `#49`, `#50`).

## Referências cruzadas

- [`../RECONSTRUCAO.md`](../RECONSTRUCAO.md) — Guia de Reconstrução (zero → deploy), Fase 6 / `#46`.
- [`../../CHANGELOG.md`](../../CHANGELOG.md) — histórico de versões e política de releases.
- [`../DEPLOY.md`](../DEPLOY.md) — pipeline, kill-switch, rollback, previews (§5) e CSP/WASM (§8.1).
