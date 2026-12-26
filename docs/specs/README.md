# Specs — Especificações de feature (`estudemarxismo/site`)

`docs/specs/` guarda a **especificação técnica de cada feature**, escrita pelo **@arq** e aprovada no **GATE 1** antes de qualquer código de produção. É o contrato que o `@dev` implementa, que o `@ui-ux` detalha em `docs/ux/` (quando `area: frontend`) e que o `@sec` verifica em `docs/reviews/`. Espelha a convenção do [`estudemarxismo/cms`](https://github.com/estudemarxismo/cms/blob/main/docs/specs/README.md).

> **Metodologia v2 (20/12/2026):** nenhuma feature nova entra em código sem spec com `status: aprovado`. Ficam fora deste fluxo as mudanças triviais (`docs`, `chore`, `ci`, `test`, `style`) e o hotfix de incidente — o hotfix registra a linha no `CHANGELOG.md` e gera a spec em seguida (`status: implementado`, retro-spec).

## Pipeline (onde a spec entra)

```text
@arq (docs/specs) -> @ui-ux (docs/ux, se area: frontend) -> GATE 1 (PO aprova)
  -> @dev (TDD) -> @sec (docs/reviews) -> @documentador -> GATE 2 (merge squash)
```

## Convenção

- **Arquivo:** `docs/specs/<feature>.md` — `<feature>` em `kebab-case`, igual ao campo `feature` do frontmatter e ao slug da branch (`feat/issue-<N>-<slug>`).
- **Um arquivo por feature.** `README.md` e `TEMPLATE.md` são reservados.
- **Template:** copie [`TEMPLATE.md`](./TEMPLATE.md), preencha e remova os comentários de orientação.
- **Retro-specs** (features que já estavam em produção quando a v2 foi adotada): `status: implementado`, evidência `path:line` em cada afirmação e `risco_efetivo` já preenchido pelo `@sec`.
- **Seções 1–10 são obrigatórias.** Onde não se aplica, escreva `N/A — <motivo>`; não apague a seção.
- **Decisões estruturais (ADR):** os ADRs do ecossistema vivem em `estudemarxismo/cms/docs/adr/` — referencie pelo número em `adr` (ex.: `[adr-0003]`).

## Frontmatter

| Campo | Valores | Quem preenche | Quando |
| :--- | :--- | :--- | :--- |
| `feature` | `kebab-case` (igual ao nome do arquivo) | @arq | draft |
| `status` | `draft` · `aprovado` · `implementado` | @arq → PO → @dev/@sec | ver ciclo abaixo |
| `area` | `frontend` · `infra` · `dados` · `seguranca` · `docs` · `backend` | @arq | draft |
| `risco_provisorio` | `baixo` · `alto` | @arq | draft |
| `risco_efetivo` | `null` até o review; depois `baixo` · `alto` | @sec | review |
| `triagem.auth` | `true` · `false` | @arq | draft |
| `triagem.pii_menor` | `true` · `false` | @arq | draft |
| `triagem.contrato_cross_repo` | `true` · `false` | @arq | draft |
| `triagem.dinheiro` | `true` · `false` | @arq | draft |
| `triagem.migracao_destrutiva` | `true` · `false` | @arq | draft |
| `contrato` | semver de `@estudemarxismo/shared` consumido (ex.: `1.4.0`); `nenhum` se não depende do contrato | @arq | draft |
| `adr` | lista de ADRs relacionados (`[adr-0003]`) ou `[]` | @arq | draft → aprovado |
| `issue` | `#<N>` do `estudemarxismo/site` (ou `—` enquanto não houver Issue) | @arq | draft |
| `branch` | `feat/issue-<N>-<slug>` ou `fix/issue-<N>-<slug>` | @arq | draft |
| `data` | `DD/MM/AAAA` da abertura do draft | @arq | draft |

`area` é a área **principal** da feature. No site o valor típico é `frontend` (páginas, ilhas React, estilos), `infra` (Workers, build, CI) ou `dados` (schema de conteúdo). O enum é o mesmo do CMS para permitir validação compartilhada.

## Triagem de risco — as 5 perguntas

Responder `true` em **qualquer** pergunta torna `risco_provisorio: alto`, o que obriga a **Modelagem de Ameaças STRIDE completa** na spec (§5 do template) e a revisão de `risco_efetivo` pelo `@sec`.

| Campo | Pergunta | Exemplos no site |
| :--- | :--- | :--- |
| `auth` | Muda autenticação, autorização, sessão, token ou caminho de login? | accesso a preview/área restrita; integração Cloudflare Access |
| `pii_menor` | Trata dado pessoal novo, dado de menor, ou muda exposição/retenção de PII? | formulário, analytics, dado do leitor (hoje tudo é local no navegador) |
| `contrato_cross_repo` | Muda contrato consumido por outro repo (ou produzido por ele)? | `@estudemarxismo/shared`, MDX/frontmatter, `navigation.ts`, FAQ/categorias/rodapé publicados pelo CMS |
| `dinheiro` | Mexe em cobrança, pagamento ou valor financeiro? | (não se aplica hoje — projeto gratuito) |
| `migracao_destrutiva` | Inclui migração destrutiva/irreversível de conteúdo ou dados? | renomear/remover campo do frontmatter em massa, trocar coleção, `_redirects` definitivo |

Regras:

- `risco_provisorio` é a **triagem** (pode ser `baixo`). `risco_efetivo` é a decisão do `@sec` no review; se divergirem, a spec volta ao `@arq` para completar o STRIDE antes do GATE 2.
- **Segredo/credencial** nunca é "risco baixo": vaza ou toca em credencial → `[BLOQUEANTE]` no review, independentemente da triagem.
- `risco_efetivo: alto` ⇒ `## STRIDE` completo no `docs/reviews/<feature>-review.md`.

## Ciclo de status

| Transição | Quem | Marco | Efeito |
| :--- | :--- | :--- | :--- |
| `draft` | @arq | — | Spec em elaboração; `risco_efetivo: null`; circula no card |
| `draft` → `aprovado` | PO | **GATE 1** | Escopo congelado; o `@dev` pode começar; o `@ui-ux` entrega `docs/ux/<feature>.md` se `area: frontend` |
| `aprovado` → `implementado` | @dev / @sec | **GATE 2** (merge squash) | Spec vira registro histórico; não reescrever |

- **Mudou de escopo depois de aprovado?** A spec volta para `draft` com uma linha na seção `10. Histórico`, nova rodada no GATE 1 e novo `risco_provisorio`.
- **Spec `implementado` é imutável no escopo.** Correções factuais (`path:line`, typo) são permitidas e registradas em `10. Histórico`.

## Índice de specs

| Spec | Status | Risco efetivo | Contrato | Issue | ADRs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [`destacar-na-timeline`](./destacar-na-timeline.md) | implementado | alto | 1.5.0 | #28 (PR #87) | — |
| [`pipeline-conteudo`](./pipeline-conteudo.md) | aprovado | alto | nenhum | #107 | adr-0020 |

Ao criar uma spec, adicione a linha acima em ordem de criação e mantenha `Status` igual ao frontmatter.

## Referências

- [`TEMPLATE.md`](./TEMPLATE.md) — formato obrigatório (seções 1–10).
- [`docs/ux/TEMPLATE.md`](../ux/TEMPLATE.md) — documento de UX obrigatório quando `area: frontend`.
- [`docs/reviews/TEMPLATE.md`](../reviews/TEMPLATE.md) — review do `@sec` (veredito, checks determinísticos, LGPD, STRIDE).
- [`docs/release-paths.txt`](../release-paths.txt) — allowlist do GATE 2 para PRs docs-only.
- ADRs do ecossistema: [`estudemarxismo/cms/docs/adr/`](https://github.com/estudemarxismo/cms/tree/main/docs/adr) (ADR-0003 = deploy do site via GitHub Actions; ADR-0005 = mídia).
