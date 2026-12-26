<!--
  Template de PR — estudemarxismo/site (metodologia v2).
  Preencha as 5 seções; não apague os títulos. O GATE 2 lê a linha "Closes #N",
  a tabela de evidência de checks e o Accuracy Score.
-->

## Summary

<!-- O que muda e por quê (2–5 linhas). Aponte a spec, o review e o ADR. -->

- **Spec:** `docs/specs/<feature>.md` (`status: aprovado`)
- **UX:** `docs/ux/<feature>.md` (se `area: frontend`; senão `N/A`)
- **Review:** `docs/reviews/<feature>-review.md` (`verdict: APROVADO`, rodada `<n>`)
- **ADR:** `estudemarxismo/cms/docs/adr/adr-NNNN-<slug>.md` (se houver decisão estrutural; senão `N/A`)
- **Escopo do PR:** `código` · `conteúdo (src/content/**)` · `docs-only`

## Issue

Closes #N

## Risco

<!-- Triagem da spec. Qualquer SIM => risco alto (STRIDE completo no review). -->

| Pergunta | Sim/Não |
| :--- | :--- |
| Muda autenticação, autorização, acesso a preview/área restrita? | |
| Trata PII novo ou dado de menor? | |
| Muda contrato cross-repo (`@estudemarxismo/shared`, MDX/frontmatter, navegação/FAQ do CMS)? | |
| Mexe em dinheiro? | |
| Migração destrutiva de conteúdo/dados (renomear campo em massa, remover coleção)? | |

- **`risco_provisorio` (spec):** `baixo` | `alto` · **`risco_efetivo` (review):** `baixo` | `alto`
- [ ] `CHANGELOG.md` atualizado em `[Unreleased]` (e `version` bumpado se `feat`/`fix`; sem bump se `docs`/`chore`/`ci`)
- [ ] `@estudemarxismo/shared` alterado: pin exato atualizado + release publicado (tag anotada no SHA aprovado) — senão `N/A`
- [ ] Conteúdo em `src/content/**` validado pelo schema (`src/lib/content-schemas.ts`) na build

## Evidência de checks

<!-- Cole a saída determinística real: comando · versão · exit code · SHA.
     Uma linha por check; N/A explícito quando não roda neste repo/PR. -->

| Check | Comando · versão | Resultado |
| :--- | :--- | :--- |
| Testes | `npm test` | |
| Lint | `npm run lint` | |
| Check | `npm run check` | |
| Build | `npm run build` | |
| A11y/E2E (se UI) | `npm run test:e2e` | |
| Lighthouse (se página/performance) | Lighthouse CI (`lighthouserc.json`) | |
| Semgrep | | |
| Trivy | | |
| Gitleaks | | |

### Accuracy Score

<!-- Obrigatório no corpo do PR (regra do PO 22/12/2026; ver skill kanban-team-tracking,
     §"Handoff de entrega (@infra)"). Vale para o handoff em curso, nunca "para o próximo". -->

**Accuracy Score: <0–100>** — (afirmações técnicas verificadas por execução/leitura direta) ÷ (total de afirmações técnicas do documento), arredondado. Se < 100, liste as afirmações não verificadas e a ação que falta para fechá-las; se não for reconstruível, declare o motivo (e o que impede a verificação).

## Plano de rollback

<!-- Como desfazer se o merge quebrar produção, de forma executável por outra pessoa. -->

- **Código/conteúdo:** `git revert <sha do squash>` em PR de revert com `Closes #N` (o deploy volta a rodar após o CI verde)
- **Deploy:** `npx --yes wrangler@4.174.0 rollback` (volta à versão imediatamente anterior, imediato) ou aba manual em Workers → Versions — ver `docs/DEPLOY.md` §4
- **Conteúdo/SEO:** URL removida precisa de redirecionamento (`_redirects`) ou volta com o revert; `sitemap`/Pagefind reindexam no próximo deploy
- **Dados:** `N/A` — o site não guarda dados no servidor (progresso do leitor é local, no navegador)
