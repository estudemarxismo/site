---
feature: <slug-da-feature>
status: draft
area: frontend
risco_provisorio: baixo
risco_efetivo: null
triagem:
  auth: false
  pii_menor: false
  contrato_cross_repo: false
  dinheiro: false
  migracao_destrutiva: false
contrato: 1.4.0
adr: []
issue: "#N"
branch: feat/issue-N-slug
data: DD/MM/AAAA
---

<!--
  TEMPLATE de spec do Estude Marxismo (site) — metodologia v2.
  Copie para docs/specs/<feature>.md, preencha e remova estes comentários.
  Valores válidos do frontmatter (detalhes em docs/specs/README.md):
    status: draft | aprovado | implementado
    area: frontend | infra | dados | seguranca | docs | backend
    risco_provisorio: baixo | alto      (qualquer SIM na triagem => alto)
    risco_efetivo: null até o review do @sec; depois baixo | alto
    triagem.*: true | false
    contrato: semver de @estudemarxismo/shared consumido (ex.: 1.4.0) ou "nenhum"
    adr: [] ou [adr-0003]   (ADRs vivem em estudemarxismo/cms/docs/adr)
  Seções 1–10 são obrigatórias. Onde não se aplica, escreva "N/A — <motivo>".
-->

# Spec — <feature> (<título legível da feature>)

## 1. Objetivo e escopo

- **Problema / motivação:** <o que dói hoje; em retro-spec, a evidência (`path:line`) que mostra o comportamento atual>
- **Objetivo:** <resultado verificável, em 1–3 frases>
- **Dentro do escopo:** <bullets objetivos — o que esta feature entrega>
- **Fora de escopo:** <bullets — o que explicitamente NÃO entra>
- **Usuários / papéis afetados:** <leitor do portal, escritor/revisor (via CMS), webmaster>

## 2. Contratos (entrada, saída, erros)

<!--
  No site a maior parte das "entradas" é: (a) o conteúdo publicado pelo CMS
  (MDX/frontmatter/JSON em src/content/ e src/data/), validado por Zod
  (src/lib/content-schemas.ts) na build; (b) parâmetros de rota; (c) dados
  locais do leitor (localStorage/IndexedDB). Valide tudo na fronteira.
-->

### 2.1 Entrada

| Origem | Contrato (tipo/schema) | Validação na fronteira | Autorização |
| :--- | :--- | :--- | :--- |
| `<ex.: frontmatter MDX de src/content/textos>` | `<ContentSchema — src/lib/content-schemas.ts>` | `<Astro content collection; Zod>` | `<pública — conteúdo do portal>` |
| `<ex.: GET /glossario/<slug>>` | `<rota estática; params>` | `<getStaticPaths + schema>` | `<pública>` |

### 2.2 Saída

| Saída | Contrato | Campos-chave | Observações |
| :--- | :--- | :--- | :--- |
| `<ex.: página /glossario/<slug>>` | `<HTML estático>` | `<título, verbete, links>` | `<sem PII; zero cookies>` |

### 2.3 Erros padronizados

Formato de referência da API (quando houver fetch a `/api/*`): `{ "error": "<CODE>", "message": "<pt-BR amigável>", "details"?: {...} }`. Para páginas estáticas, registre o comportamento da página de erro.

| HTTP / caso | `error` | Quando ocorre | Comportamento visível |
| :--- | :--- | :--- | :--- |
| 404 | `NOT_FOUND` | `<slug inexistente>` | `<página 404.astro com busca>` |
| 500 / build | `BUILD_ERROR` | `<frontmatter inválido no build>` | `<build falha e o CI/review segura o merge>` |
| 400 | `VALIDATION_ERROR` | `<parâmetro inválido>` | `<mensagem + volta ao índice>` |

## 3. Regras de negócio e requisitos de performance

### 3.1 Regras de negócio

| # | Regra (testável) | Justificativa | Evidência / teste |
| :--- | :--- | :--- | :--- |
| R1 | <regra em voz afirmativa> | <por quê> | `<teste ou path:linha>` |

### 3.2 Performance

| Métrica | Alvo | Como medir |
| :--- | :--- | :--- |
| `<ex.: LCP mobile da página>` | `<ex.: ≥ 95 no Lighthouse CI (lighthouserc.json)>` | `<Lighthouse CI no PR>` |
| `<ex.: JS no first load>` | `<ex.: ilha mínima; sem hidratação desnecessária>` | `<build + relatório>` |

> Sem requisito específico? Registre `N/A — <motivo>` e informe o baseline observado.

## 4. Casos de borda

| # | Cenário | Comportamento esperado | Coberto por |
| :--- | :--- | :--- | :--- |
| B1 | `<conteúdo ausente/vazio ou campo opcional não preenchido>` | `<o que acontece>` | `<teste planejado>` |
| B2 | `<slug duplicado ou URL antiga>` | | |
| B3 | `<JS desligado / tema escuro / 320px>` | | |

## 5. Modelagem de ameaças (STRIDE)

<!--
  Obrigatório se risco_provisorio: alto (qualquer SIM na triagem).
  Se risco_provisorio: baixo, escreva: "N/A — risco baixo (triagem sem SIM)".
  Toda mitigação obrigatória precisa de evidência (path:line) ou teste.
-->

| Categoria | Ameaça (como o ataque ou erro explora) | Mitigação obrigatória | Evidência (`path:line`) ou teste |
| :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | `<ex.: preview de PR acessível por link público>` | `<ex.: Cloudflare Access no preview>` | |
| **T** — Adulteração (Tampering) | `<ex.: HTML/JS injetado no build>` | `<ex.: CSP em public/_headers; sem script externo>` | |
| **R** — Repúdio (Repudiation) | `<ex.: negar origem de alteração editorial>` | `<ex.: PR/commit assinado pelo App; trilha no CMS>` | |
| **I** — Vazamento de dados (Information disclosure) | `<ex.: PII do leitor em analytics ou log>` | `<ex.: zero cookies; dados só em localStorage/IndexedDB>` | |
| **D** — Negação de serviço (Denial of service) | `<ex.: página/payload gigante; loop de build>` | `<ex.: limite de tamanho no schema; build time limitado>` | |
| **E** — Elevação de privilégio (Elevation of privilege) | `<ex.: rota/função que expõe área restrita>` | `<ex.: nada privilegiado no cliente; segredo nunca no bundle>` | |

## 6. Fluxos e máquina de estados

<!-- Obrigatório quando houver estado, autenticação, integração assíncrona ou transição crítica. Caso contrário: "N/A — <motivo>". -->

```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> aprovado: GATE 1 (PO)
    aprovado --> implementado: GATE 2 (merge squash)
```

## 7. Especificação de integração

| Integração | Direção | Contrato / protocolo | Versão / pin | Permissões / segredo | Tratamento de falha |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `<ex.: @estudemarxismo/shared>` | consumidor | `<tipos/schemas usados>` | `<semver exato>` | `<nenhum>` | `<guarda de pin no CI>` |
| `<ex.: publish do CMS (MDX/frontmatter/JSON)>` | consumidor | `<coleções src/content/ e dados src/data/>` | `—` | `—` | `<validação Zod na build>` |
| `<ex.: Cloudflare Workers (Static Assets)>` | deploy | `<wrangler.jsonc; workflow_run do CI>` | `—` | `<CLOUDFLARE_API_TOKEN no CI>` | `<rollback de versão; revert>` |

- **Envs novas:** `<nome · build ou runtime · onde configurar (GitHub secrets/vars, wrangler.jsonc)>` — ou `nenhuma`.
- **Migrações:** `N/A — sem banco` ou `<coleção/campo do frontmatter: o que muda, alcance (nº de arquivos), reversível? script de backfill>`.
- **Contrato cross-repo:** `nenhum` ou a versão de `@estudemarxismo/shared` pinada aqui + a versão publicada pelo `schemas` (tag anotada no SHA aprovado) + os dois reviews.

## 8. Critérios de aceite (testes obrigatórios)

- [ ] `<Critério 1 — verificável por teste automatizado (vitest/Playwright/astro check); cite o arquivo/suíte esperado>`
- [ ] `<Critério 2 — cobre o caso de borda B1>`
- [ ] `<Critério 3 — regressão do fluxo existente que não pode quebrar>`
- [ ] `<A11y: axe WCAG 2.2 AA nos 3 temas, se UI (tests/e2e/privacy-and-wcag-audit.spec.ts)>`
- [ ] `<Performance: Lighthouse CI dentro do alvo (se a página mudou)>`

> Cada critério vira pelo menos um teste no PR. O `@sec` confere a lista no `docs/reviews/<feature>-review.md`.

## 9. Premissas, ambiguidades e decisões abertas

| # | Tipo | Descrição | Decisão adotada / quem decide |
| :--- | :--- | :--- | :--- |
| P1 | Premissa | `<algo assumido por falta de informação na Issue>` | `@arq — confirmar com o PO` |
| D1 | Aberta | `<ponto que exige decisão do PO>` | `PO — GATE 1` |

## 10. Histórico

| Data | Status | Evento | Ref |
| :--- | :--- | :--- | :--- |
| DD/MM/AAAA | draft | Spec criada pelo @arq | `t_XXXXXXXX` |
