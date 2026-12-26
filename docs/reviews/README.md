# Reviews — Revisão independente do `@sec` (`estudemarxismo/site`)

`docs/reviews/` guarda o **review de cada feature**, escrito pelo **@sec** antes do GATE 2. É o artefato que transforma o veredito em prova: o que foi verificado, com qual comando, sobre qual range imutável de commits, o que foi encontrado e como cada achado foi fechado. Espelha a convenção do [`estudemarxismo/cms`](https://github.com/estudemarxismo/cms/blob/main/docs/reviews/README.md).

> **Regra v2:** merge squash no GATE 2 só com `docs/reviews/<feature>-review.md` e `verdict: APROVADO` — ou com o PO aceitando explicitamente o risco residual, registrado no card.

## Pipeline

```text
@dev (TDD) -> @sec (docs/reviews/<feature>-review.md) -> @documentador -> GATE 2 (PO autoriza; merge squash)
```

## Convenção

- **Arquivo:** `docs/reviews/<feature>-review.md` (ex.: `busca-fulltext-review.md`), mesmo `<feature>` da spec.
- **Template:** [`TEMPLATE.md`](./TEMPLATE.md).
- **Range congelado:** `range: <base>..<head>` com SHAs completos. O veredito vale para aquele range; `main` móvel não o invalida nem o amplia. Push novo ⇒ nova rodada sobre o novo `head`.
- **Uma linha por check determinístico:** comando · versão · exit code · contagem por severidade · SHA.
- **Honestidade do check:** check que ainda não existe no repo é registrado como `N/A — não instrumentado (card t_XXXXXXXX)`; nunca `PASS` inventado.

## Frontmatter

| Campo | Valores | Observação |
| :--- | :--- | :--- |
| `feature` | `kebab-case` | igual ao nome do arquivo, sem o sufixo `-review` |
| `issue` | `#<N>` | Issue do site |
| `range` | `<base-sha>..<head-sha>` | SHAs completos do range revisado |
| `reviewed_at` | ISO-8601 com fuso (`2026-12-20T01:30:00-03:00`) | instante do veredito |
| `verdict` | `APROVADO` · `REPROVADO` | regras abaixo |
| `rounds` | inteiro ≥ 1 | nº da rodada que produziu o veredito |
| `findings` | `bloqueante` · `alto` · `medio` · `sugestao` | contagem **aberta** na última rodada (em `APROVADO`: bloqueante e alto = 0) |
| `checks` | `tests` · `lint` · `semgrep` · `trivy` · `gitleaks` → `PASS` · `FAIL` · `N/A` | `PASS` só com o comando colado em `## Checks determinísticos` |
| `fechados` | lista `{achado, commit, teste}` | mapa achado → commit + teste que prova o fechamento |

## Regras do veredito

- **`APROVADO`** exige: `bloqueante: 0` e `alto: 0` abertos; `checks` sem `FAIL` (PASS ou N/A justificado); todo achado BLOQUEANTE/ALTO das rodadas anteriores em `fechados`; LGPD preenchida (com `N/A` explícito); STRIDE completo se `risco_efetivo: alto`.
- **`[BLOQUEANTE]` e `[ALTO]` sempre voltam** — reprovam a rodada, são corrigidos pelo `@dev` e só saem da contagem quando entram em `fechados` (commit + teste).
- **`[MÉDIO]` e `[SUGESTÃO]`** não reprovam, mas **só viram pendência com id de card** (`t_XXXXXXXX`, dono e título) na §Pendências. "Fica para depois" sem card é achado aberto.
- **Segredo** (credencial, chave, token em claro) = `[BLOQUEANTE]` independentemente do risco da feature → rotação + card `@infra`.
- **Circuit Breaker:** 3 rodadas `REPROVADO` na mesma feature ⇒ o `@sec` para e escala ao PO (não há 4ª rodada automática).
- **Retro-review** (feature já em produção na adoção da v2): veredito real, inclusive `REPROVADO`; achado sem fix ainda entra em `Pendências` com card proposto.

## Estrutura obrigatória

1. `## Checks determinísticos` — saída colada: comando · versão · exit code · contagem · SHA (testes, lint, `astro check`, build, Lighthouse/axe quando UI, Semgrep, Trivy, Gitleaks).
2. `## Rodadas` — uma subseção por rodada: achados com `Arquivo:linha`, severidade e evidência; nos re-reviews, o antes → depois.
3. `## Fechados` — espelho legível do `fechados:` do frontmatter (achado → commit + teste).
4. `## Pendências` — MÉDIO/SUGESTÃO com **card id obrigatório**, dono e prazo.
5. `## LGPD` — os 7 itens fixos abaixo, `N/A` explícito quando não se aplica.
6. `## STRIDE` — obrigatório se `risco_efetivo: alto`: 6 categorias com ameaça, mitigação e evidência; senão `N/A — risco baixo`.

### Checklist LGPD (7 itens)

| # | Item | `N/A` aceitável? |
| :--- | :--- | :--- |
| 1 | Base legal e finalidade do tratamento | sim, se não há tratamento novo |
| 2 | Minimização — só os dados necessários | sim |
| 3 | PII em logs/URLs/analytics (mascaramento, zero cookie) | não — sempre verificar |
| 4 | Dado de menor (*best interest*) | sim — hoje `N/A — sem coleta de dado de menor no portal` |
| 5 | Retenção e descarte (dados locais do leitor) | sim |
| 6 | Direitos do titular (acesso/correção/eliminação) | sim |
| 7 | Fixtures e ambientes não-produção (TLD `.test`, sem e-mail real) | não — sempre verificar |

## Índice de reviews

| Feature | Veredito | Rodadas | Range | Data |
| :--- | :--- | :--- | :--- | :--- |
| [`destacar-na-timeline`](./destacar-na-timeline-review.md) — produtor `schemas` (PR #10) | `APROVADO` | 1 | `3c477c6..e80cc13` | 21/12/2026 |
| [`destacar-na-timeline`](./destacar-na-timeline-review.md) — consumidor `site` (PR #87) | `APROVADO` | 2 | `5d095f8..ca00b226` | 21/12/2026 |
| [`pipeline-conteudo`](./pipeline-conteudo-review.md) — site (PR #111) | `APROVADO` | 3 | `6a22d02..1687c19` | 25/12/2026 |
| [`gate2-base-ref`](./gate2-base-ref-review.md) — site (PR #114) | `APROVADO` | 1 | `6a22d02..3f4d2e9` | 25/12/2026 |
| [`gate2-self-review-forge`](./gate2-self-review-forge-review.md) — site (PR #124) | `APROVADO` | 3 | `555ae13..895c9de` | 26/12/2026 |
| [`gate2-prt`](./gate2-prt-review.md) — site (PR #125) | `APROVADO` | 2 | `555ae13..7deee77` | 26/12/2026 |
| [`preview-comment-sigpipe`](./preview-comment-sigpipe-review.md) — site (PR #129) | `APROVADO` | 2 | `d7a5ea9..e073c11` | 26/12/2026 |
| [`markdownlint-site`](./markdownlint-site-review.md) — site (PR #144) | `APROVADO` | 7 | `64e21a5..1532b7b` | 26/12/2026 |
| [`pr-template-accuracy`](./pr-template-accuracy-review.md) — site (PR #139) | `APROVADO` | 1 | `d7a5ea9..a960d4c` | 26/12/2026 |

## Referências

- [`TEMPLATE.md`](./TEMPLATE.md) — formato obrigatório.
- [`docs/specs/README.md`](../specs/README.md) — triagem de risco e `risco_efetivo`.
- [`docs/specs/TEMPLATE.md`](../specs/TEMPLATE.md) — §5 STRIDE.
- [`docs/release-paths.txt`](../release-paths.txt) — allowlist do GATE 2 (PR docs-only).
