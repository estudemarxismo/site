# UX — Documentos de experiência (`estudemarxismo/site`)

`docs/ux/` guarda o **documento de UX por feature** — fluxo, Design System, estados, microcopy e acessibilidade — escrito pelo **@ui-ux** quando a spec tem `area: frontend` e aprovado no **GATE 1** junto com a spec. Também recebe os **retro-UX** por fluxo previstos na Onda 2 da adequação v2.

> **Regra v2:** toda feature com `area: frontend` em `docs/specs/<feature>.md` precisa de `docs/ux/<feature>.md` com `status: aprovado` antes do `@dev` começar a codificar UI.

## Pipeline

```text
@arq (docs/specs/<feature>.md) -> @ui-ux (docs/ux/<feature>.md) -> GATE 1 (PO aprova spec + UX)
  -> @dev (TDD) -> @sec (docs/reviews) -> @documentador -> GATE 2 (merge squash)
```

## Convenção

- **Arquivo:** `docs/ux/<feature>.md` — mesmo `<feature>` (kebab-case) da spec em `docs/specs/<feature>.md`.
- **Template:** [`TEMPLATE.md`](./TEMPLATE.md) — 7 seções obrigatórias (§0–§7).
- **Frontmatter:** `feature`, `status` (`draft` · `aprovado` · `implementado`), `issue`, `spec` (caminho da spec), `telas` (lista), `data`.
- **Sem seção vazia:** onde não se aplica, escreva `N/A — <motivo>`; não apague a seção.
- **Microcopy é texto final:** títulos, labels, botões, validações e erros saem prontos do doc — o `@dev` não inventa texto.
- **Reusar antes de criar:** componente novo só com justificativa explícita na §2.

## Regras por seção (o que o review rejeita)

| Seção | Mínimo aceitável |
| :--- | :--- |
| §0 Contexto | Issue, spec e telas afetadas nomeadas (`path:line` de rota/componente) |
| §1 Fluxo | Mermaid com caminho feliz **e** caminhos de erro; diagrama só do feliz é rejeitado |
| §2 Componentes/DS | Componente reutilizado citado (`src/components/…`, ilhas em `src/components/islands/`) e token do `design-tokens.json`/`global.css` |
| §3 Matriz de estados | Toda tela/bloco × Loading · Empty · Error · Success preenchida (nenhuma célula em branco) |
| §4 Microcopy | Texto final em pt-BR: título, label, placeholder, botão, validação, erro |
| §5 A11y | WCAG 2.2 AA nos 3 temas (Papel · Sépia · Arquivo): foco visível, teclado, `aria-*`, contraste, `reduced-motion` |
| §6 Responsividade | Mobile/desktop, alvo de toque ≥ 44px, reflow 320px / zoom 200% |
| §7 Riscos | Decisões abertas com dono (PO) e impacto |

## Referências vivas do Design System

- [`docs/DESIGN_DIRECTION.md`](../DESIGN_DIRECTION.md) — direção visual *Atlas Dialético* (paleta, tipografia, motion).
- [`docs/design-tokens.json`](../design-tokens.json) — **fonte única** dos tokens (v2.3.0: cores dos 3 temas, tipografia, espaçamento, raios, motion, breakpoints).
- `src/styles/global.css` — implementação dos tokens em CSS (sincronização manual — confira o par token ↔ CSS).
- [`docs/UX-RESEARCH-REPORT.md`](../UX-RESEARCH-REPORT.md) — pesquisa de UX/leitura longa (referência pré-código).
- [`docs/POLITICA_VERSOES_SEGURANCA.md`](../POLITICA_VERSOES_SEGURANCA.md) — privacidade by design (zero cookies; progresso local).

> O Design System consolidado (tokens ↔ CSS, inventário com matriz de estados) é a primeira entrega da Onda 2 e passa a ser a referência principal da §2.

## Índice de documentos de UX

| Feature | Issue | Status | Spec | Telas |
| :--- | :--- | :--- | :--- | :--- |
| [`destacar-na-timeline.md`](./destacar-na-timeline.md) | `#28` | `implementado` | `docs/specs/destacar-na-timeline.md` (PR #82, head `f60a562`) | 2 (linha do tempo · explorador ISOTYPE) |
| [`site-publico.md`](./site-publico.md) | `N/A` — retro-UX do portal | `draft` | `N/A` — retro-UX | 6 (leitura · busca · glossário · linha do tempo · listagens SSG · estados de serviço) |

Ao criar um documento, adicione a linha acima e mantenha `Status` igual ao frontmatter.
