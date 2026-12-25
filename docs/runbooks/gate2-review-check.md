# GATE 2 técnico — check do parecer do `@sec`

O GATE 2 sempre teve duas metades: **procedural** (o PO autoriza o merge squash) e
**técnica** (o GitHub impõe PR + checks verdes). O `docs/reviews/<feature>-review.md`
do `@sec` é a prova do review independente, mas até 24/12/2026 era só procedimental:
o ruleset `protege-main` deste repositório tem
`required_approving_review_count: 0` e o GitHub nunca registrou um review formal
(`GET /pulls/<N>/reviews` vazio em todos os PRs do histórico). O incidente que expôs
isso foi no irmão `cms`: o PR `cms#180` foi mergeado em squash **antes** de o parecer
existir (card `t_01ce5ce8`); o parecer retroativo entrou depois (`#182` → `08cce36`).

Este check fecha a metade técnica: se um PR **não** é docs-only e **não** traz um
parecer `APROVADO` cobrindo o seu head, o job fica vermelho.

## O que o check verifica

Fonte: `scripts/check-gate2-review.mjs` (sem dependências, roda em ~1 s).

1. **Isenções** (não exige parecer):
   - PR em `draft`;
   - autor bot (`dependabot[bot]`, `renovate[bot]`, `github-actions[bot]`);
   - rótulo em `GATE2_EXEMPT_LABELS` (default `gate2-exempt,skip-gate2`);
   - **docs-only**: todos os arquivos do diff estão na allowlist
     `docs/release-paths.txt` (irmã do GATE 2 reduzido).
2. **Parecer exigido** quando o diff toca código (`src/**`, `scripts/**`,
   `public/**`, `.github/**`… — tudo fora da allowlist). Vale um
   `docs/reviews/*-review.md` que:
   - tenha `verdict: APROVADO`;
   - declare `pr: "#N"` igual ao PR atual (**obrigatório** quando o campo existe —
     evita casar o parecer de outro PR cujo range é ancestral);
   - cubra o head do PR: `head:`/`range` iguais ao head, **ou** um ancestral do
     head cujo *drift* (commits entre o review e o head) toque só a allowlist.
     Push que mude **código** depois do review invalida o parecer — nova rodada.

O parecer é procurado **na `main`** (entra por PR docs-only **antes** do PR de
código, como já é a prática) e também no diff do próprio PR.

## Anti-forja — de onde o gate roda

O check **não** executa o script da árvore do PR. O passo materializa o conteúdo
de `scripts/` a partir do **ref base confiável** (`GATE2_TARGET_REF`, por padrão
`origin/main`) num diretório temporário (`git archive`) e roda
`node <tmp>/scripts/check-gate2-review.mjs` de lá. Assim, um PR que adultere
`scripts/check-gate2-review.mjs` — ou o classificador importado
`scripts/ci/classify-scope.mjs` — **não** consegue forjar o próprio veredito: o
gate que o julga é sempre o da `main`. É o mesmo padrão anti-forja dos jobs
`scope` de `ci.yml`/`security.yml`/`preview.yml` (checkout do `base.sha`).

O `fetch-depth: 0` do checkout é mantido: o **código** do gate vem do ref base,
mas o script continua lendo o repositório (cwd) via `git show`/`merge-base`/
`diff` contra os SHAs do PR. O passo é *fail-closed*: se o ref base não tiver
`scripts/check-gate2-review.mjs`, o `git archive`/`test -f` falha e o job fica
vermelho.

> Um tipo de commit (`chore`/`ci`/`test`/`style`) **não** isenta por si só: a
> allowlist é por **caminho**. `chore(assets)` que versiona `public/*.png`, ou
> `ci(...)` que mexe em `.github/**`, tocam o produto e continuam exigindo parecer
> — coerente com `AGENTS.md` §3 ("alterações triviais dispensam **spec**, mas ainda
> passam por branch + PR + checks").

## Modos

| `GATE2_MODE` | Comportamento | Bloqueia merge? |
| :--- | :--- | :--- |
| `report` | nunca falha o job; emite `::warning` + step summary | não |
| `enforce` (**default**) | `exit 1` quando falta o parecer | sim — o check está em `required_status_checks` |

O check nasceu em **report-only** e virou **bloqueante** em 26/12/2026 (decisão
D1 do PO). As duas mudanças exigidas foram aplicadas:

1. `GATE2_MODE: enforce` no workflow (este PR);
2. `GATE 2 — parecer @sec` na lista `required_status_checks` do ruleset
   `protege-main` pelo `@maestro` (ver §Diff do ruleset abaixo).

`report` continua disponível como rollback/depuração, mas exige mudar o workflow.

## Validação (histórico real deste repositório)

| Cenário | PR/head | Esperado | Resultado |
| :--- | :--- | :--- | :--- |
| parecer existe mas head avançou com **código** e o parecer não declara `pr:` | `#87` (`b9e8356`) | FAIL | FAIL (exit 1) |
| `fix(deps)` sem parecer | `#101` | REPORT/FAIL | REPORT (`report`), FAIL (`enforce`) |
| `chore(assets)` sem parecer (não é docs-only) | `#103` | REPORT/FAIL | REPORT (`report`), FAIL (`enforce`) |
| PR docs-only | — | isento | isento |
| autor Dependabot | — | isento | isento |

Nota: `#87` é um **falso-positivo esperado** do modo estrito — o parecer
`destacar-na-timeline` foi escrito sem o campo `pr:` e sem congelar o head final.
É exatamente o tipo de caso que o modo report-only existe para medir antes de o
check virar bloqueante (o conserto é o `@sec` declarar `pr: "#N"` e `head:` no
frontmatter, como fazem os pareceres recentes do `cms`).

## Limites conhecidos

- **Bypass.** O ruleset `protege-main` lista `OrganizationAdmin` com
  `bypass_mode: always`. Um admin pode mesclar por cima de qualquer ruleset —
  inclusive deste check. Nenhum ruleset constrange o próprio admin; o que este
  check faz é tornar o caminho irregular **explícito e auditável**.
- **Anti-forja do passo, não do workflow.** O passo do gate roda o **código** do
  ref base (§Anti-forja), mas o **arquivo de workflow**
  (`.github/workflows/gate2-review.yml`) ainda é o do merge ref do PR — em
  eventos `pull_request` o GitHub executa a definição trazida pelo PR. Um
  colaborador com push que edite o próprio `gate2-review.yml` pode, portanto,
  neutralizar o passo antes que ele rode. Mitigação plena exigiria migrar o
  gatilho para `pull_request_target` (definição sempre da base) com checkout
  explícito e sem segredos no passo — mudança de gatilho fora do escopo deste
  card; registrada como dívida.
- **Mesma classe nos irmãos.** `estudemarxismo/cms` e `estudemarxismo/schemas`
  usam o mesmo `gate2-review.yml` + `scripts/check-gate2-review.mjs` executados
  da árvore do PR (verificado em 26/12/2026); a mesma correção precisa ser
  replicada lá (cards de infra).
- **Squash.** Os PRs entram por squash, então o head do PR nunca aparece no
  histórico da `main`: casar parecer por SHA só funciona contra o head vivo do
  PR (é o caso de uso) — nunca contra a `main`.

## Diff do ruleset (aplicado em 26/12/2026 — decisão D1 do PO)

```text
PATCH /repos/estudemarxismo/site/rulesets/30040966
   "required_status_checks": [
     ...existentes...,
+    { "context": "GATE 2 — parecer @sec" }
   ]
```

## Operação

```bash
# rodar o check localmente (ex.: depurar um PR)
node scripts/check-gate2-review.mjs --repo estudemarxismo/site --pr 87 \
  --base <base-sha> --head <head-sha> --author opedropontes --mode report
```
