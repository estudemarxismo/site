# Handoff — Fase 5: Auditoria de Qualidade (pós-soft-beta)

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 5 — Auditoria de Qualidade` (endurecimento de E2E, tema, paridade de schemas, performance, busca, acessibilidade e PWA **depois** do soft beta — cobre parte do que o GitHub agrupou nos milestones `Fase 5` e `Fase 6`; ver nota abaixo)
- **Período:** 16/12/2026 → 17/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Milestones (GitHub):**
  - `Fase 5 — Polimento & Correções` → `#35`, `#36`, `#37`, `#39`, `#43`
  - `Fase 6 — Excelência: código enxuto, performance e documentação replicável` → `#38`, `#40`, `#41`, `#42`
  - `#34` (Docs) e o incidente P0 **não** têm milestone.
  - > Nota: os cards/handoffs tratam a auditoria de qualidade como um bloco único ("Fase 5"), embora os issues estejam distribuídos entre os dois milestones acima. O agrupamento aqui segue o **escopo** (qualidade), não o rótulo do milestone.
- **SHA final (tip da `main` no encerramento):** `e176994`
- **Issues concluídas:** `#34`, `#35`, `#36`, `#37`, `#38`, `#39`, `#40`, `#41`, `#42`, `#43` + um **incidente P0** documentado sem issue (§2)
- **Commits de referência:** `4b94084`, `e16f989`, `1e72d94`, `dc78e9b`, `7c3b666`, `ac1d25c`, `ce00a39`, `451823a`, `d5eea4e`, `e6c5a07`, `4b84d2f`, `bcad930`, `e176994`
- **Handoffs anteriores consultados:**
  - [`HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](HANDOFF_FASE_1_FUNDACAO_TECNICA.md)
  - [`HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md)
  - [`HANDOFF_FASE_2_CORE_VISUAL.md`](HANDOFF_FASE_2_CORE_VISUAL.md)
  - [`HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md`](HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md)
  - [`HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md`](HANDOFF_FASE_4_QUALIDADE_E_LANCAMENTO.md)

---

## 1. Inventário de Entregáveis Concluídos (issue → SHA → evidência)

> Cada linha cita o SHA do commit na `main`, o run de CI verde que o valida
> (`https://github.com/estudemarxismo/site/actions/runs/<id>`) e os arquivos-chave
> (`path:line` quando útil). Os itens detalhados por issue estão também no
> [`CHANGELOG.md`](../../CHANGELOG.md) (seção `[Unreleased]`).

| Issue | Título | SHA | CI run | Arquivos-chave |
| :--- | :--- | :--- | :--- | :--- |
| `#34` | [Docs] Replicar `AGENTS.md` no repositório `site` | `4b94084` | `49947910397` | [`AGENTS.md`](../../AGENTS.md) (novo, 264 linhas) |
| `#35` | E2E: eliminar flakiness do acordeão da Home (esperas por estado, sem `waitForTimeout`) | `e16f989` | `49884790880` | [`tests/e2e/home.spec.ts`](../../tests/e2e/home.spec.ts) |
| `#36` | Auditoria WCAG: corrigir tema inválido `'escuro'` → `'dark'` nas 8 rotas | `1e72d94` | `49889092930` | [`src/lib/theme.ts`](../../src/lib/theme.ts), [`src/layouts/BaseLayout.astro`](../../src/layouts/BaseLayout.astro), [`tests/unit/theme.test.ts`](../../tests/unit/theme.test.ts), [`tests/e2e/theme-tokens.spec.ts`](../../tests/e2e/theme-tokens.spec.ts) |
| `#37` | Paridade de schemas `site` ↔ CMS (`authorRefSchema.nome` + trava no CI) | `dc78e9b` | `49892616786` | [`tests/unit/author-ref-parity.test.ts`](../../tests/unit/author-ref-parity.test.ts), [`tests/unit/fixtures/author-ref-parity.cases.json`](../../tests/unit/fixtures/author-ref-parity.cases.json) |
| `#38` | Performance: remover `zod` (~90 KB) do bundle do cliente | `7c3b666` | `49898560726` | [`src/lib/catalog.ts`](../../src/lib/catalog.ts), [`src/lib/study-guards.ts`](../../src/lib/study-guards.ts), [`src/lib/content-schemas.ts`](../../src/lib/content-schemas.ts) |
| `#39` | Busca: filtros de período e tempo de leitura no Pagefind + estratégia multilíngue | `ac1d25c` | `49903781139` | [`src/components/islands/SearchModal.tsx`](../../src/components/islands/SearchModal.tsx), [`src/lib/search.ts`](../../src/lib/search.ts), [`src/lib/reading.ts`](../../src/lib/reading.ts) |
| `#40` | Performance: Lighthouse mobile/*throttled* + assertions de TBT no CI | `ce00a39` (+ `451823a`) | `49913962508` (+ `49919184280`) | [`lighthouserc.json`](../../lighthouserc.json), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) |
| `#41` | Acessibilidade: verificação automática de contraste dos tokens a partir do `global.css` | `d5eea4e` | `49918485981` *(ver nota)* | [`tests/unit/design-tokens-contrast.test.ts`](../../tests/unit/design-tokens-contrast.test.ts) |
| `#42` | Limpeza: islands mortas + glossário duplicado + poda dos bundles de UI do Pagefind | `e6c5a07` | `49942645299` | [`scripts/prune-pagefind-ui.mjs`](../../scripts/prune-pagefind-ui.mjs), [`src/components/Termo.astro`](../../src/components/Termo.astro) |
| `#43` | PWA: cache de `/audio/` no service worker (MP3 opcional offline + `Range`) | `4b84d2f` | `49946224056` | [`public/sw.js`](../../public/sw.js), [`public/_headers`](../../public/_headers), [`tests/e2e/pwa-audio-offline.spec.ts`](../../tests/e2e/pwa-audio-offline.spec.ts) |

**Nota sobre `#41`:** o run de CI do commit `d5eea4e` (`49918485981`) foi **cancelado** (superseded) e o commit seguinte, `451823a`, foi quem passou no CI (`49919184280`) já carregando a trava de contraste. Resultado publicado no `main` — sem efeito funcional.

### Destaques por entrega

- **`#38` — zod fora do bundle do cliente:** a camada consumida por ilhas (`client:*`) foi extraída para módulos *client-safe* (`catalog.ts` para rótulos/metadados e `study-guards.ts` para validações de storage). `src/lib/content-schemas.ts` passa a ser **somente de build** (frontmatter Astro, `content.config.ts`, endpoints e testes); as ilhas importam **apenas tipos**. Um chunk inteiro de `~89,7 KB` (`schemas.*.js`) foi eliminado; total de JS do cliente **819,6 KB → 726,0 KB** (raw, −11,4%) e **261,4 KB → 235,0 KB** (gzip, −10,1%). A política de instância única de `zod` (`POLITICA_VERSOES_SEGURANCA.md` §4.1) permanece intacta.
- **`#39` — filtros de busca:** `data-pagefind-filter` para `year` e `reading-time` (faixa `≤5`/`5-10`/`>10` min, de `tempo_leitura_min` via `readingTimeBucket` em [`src/lib/reading.ts`](../../src/lib/reading.ts)); a `SearchModal` ganhou os controles **Período** e **Tempo de leitura**, combináveis com os eixos existentes (Tipo · Categoria · Nível · Autor). Chaves de filtro em inglês, rótulos PT-BR.
- **`#40` — Lighthouse mobile:** perfil `formFactor: mobile` + `throttlingMethod: simulate` (CPU 4× / *slow-4G*), `numberOfRuns: 3` por URL ([`lighthouserc.json:12-15`](../../lighthouserc.json)); assertions migradas para `assertMatrix` (LCP/CLS + **TBT**) por URL ([`lighthouserc.json:20`](../../lighthouserc.json)). Thresholds calibrados como **piso de regressão** (margem ~10–20% sobre o baseline real), documentados em [`docs/DEPLOY.md`](../DEPLOY.md) §6.
- **`#42` — limpeza:** removidas as islands mortas `GlossaryPopover.tsx`, `FootnotePopover.tsx` e `HealthBadge.tsx`, o data file `src/data/glossary.ts` (glossário passa a ter **fonte única**: a content collection `glossario`) e a suíte de fumaça obsoleta. O passo pós-build [`scripts/prune-pagefind-ui.mjs`](../../scripts/prune-pagefind-ui.mjs) remove os bundles de UI do Pagefind comprovadamente mortos (~388 KB/build).
- **`#43` — PWA áudio:** o [`public/sw.js`](../../public/sw.js) intercepta `/audio/*` com **cache-first** + orçamento explícito (`AUDIO_MAX_ENTRIES = 10`, `AUDIO_MAX_BYTES = 50 MB` — [`public/sw.js:19-20`](../../public/sw.js)) e descarte **LRU**, com suporte a **`Range`** (`206`/`416`/`Content-Range`). [`public/_headers:18`](../../public/_headers) adiciona `/audio/* → Cache-Control: public, max-age=604800`.

---

## 2. Incidente P0 — Busca morta em produção (CSP × WASM do Pagefind)

> **Não era issue** — foi um incidente operacional descoberto pós-deploy e corrigido na madrugada de **17/12/2026**. Documentado aqui como parte do encerramento da fase.

- **Sintoma:** em produção, a busca (`⌘K`) não carregava: `Failed to load the Pagefind WASM: CompileError: … violates CSP`. O índice estava íntegro (30/31 páginas indexadas) — o problema era a **CSP**.
- **Causa raiz:** o Pagefind 1.6 compila o índice como **WebAssembly** (`WebAssembly.instantiate`). A CSP de produção tratava essa compilação como *eval* e a barrava.
- **Correção (`bcad930`):** adicionada a palavra-chave **`'wasm-unsafe-eval'`** ao `script-src` de [`public/_headers:7`](../../public/_headers) — a **exceção mínima** para compilar WASM. O restante da CSP foi **preservado sem afrouxamento** (em particular, **não** foi adicionado `'unsafe-eval'`, vetor clássico de XSS).
- **Regressão travada (`e176994`):**
  - [`tests/unit/infra-config.test.ts:44-47`](../../tests/unit/infra-config.test.ts) — asserta que o `script-src` **contém** `'wasm-unsafe-eval'` e **não contém** `'unsafe-eval'`.
  - [`tests/unit/csp-pagefind-contract.test.ts`](../../tests/unit/csp-pagefind-contract.test.ts) — **contrato capacidade ↔ CSP**: enquanto o Pagefind existir (deriva de deps/build/lock/source), a diretiva de WASM é exigida.
  - [`tests/e2e/search-csp.spec.ts`](../../tests/e2e/search-csp.spec.ts) — a busca é exercitada **de verdade sob a CSP real**: o harness [`scripts/serve-dist.mjs`](../../scripts/serve-dist.mjs) passou a **replicar o `_headers` de produção** em todas as respostas (o `npm run preview` do Astro **não** aplica `_headers`, por isso o harness próprio). Esta prova teria ficado vermelha com a CSP antiga.
- **Evidência:** CI `49960464940` (`bcad930`) e CI `49963042126` (`e176994`), ambos `success`; deploys correspondentes (`49961665556`, `49964243432`) `success`.
- **Documentação:** [`docs/DEPLOY.md`](../DEPLOY.md) §8.1 (por que `'wasm-unsafe-eval'` e **não** `'unsafe-eval'`) e [`docs/GUIA_WEBMASTER.md`](../GUIA_WEBMASTER.md) §6.1.

---

## 3. Decisões Consolidadas (registro ADR-estilo)

> O repositório `site` **não** mantém uma pasta `docs/adr/` (os ADRs vivem no repositório **CMS**, ex.: `adr-0003` — modelo de deploy — e `adr-0005` — evolução de imagem). As decisões abaixo derivam de commits/documentos reais e são registradas no formato ADR para rastreabilidade.

- **D5-1 — Piso de regressão ≠ budget de produto (Lighthouse).** O CI de performance mede **mobile throttled** e trava um **piso de regressão** (com margem) em vez do alvo do PRD. O fechamento dos budgets (LCP < 2,0 s etc.) ficou explicitamente como escopo da `#47` (Fase 6). *Fonte:* [`docs/DEPLOY.md`](../DEPLOY.md) §6, [`CHANGELOG.md`](../../CHANGELOG.md).
- **D5-2 — CSP mínima para WASM.** Liberar **`'wasm-unsafe-eval'`**, nunca `'unsafe-eval'`. *Fonte:* [`public/_headers:7`](../../public/_headers), [`tests/unit/infra-config.test.ts`](../../tests/unit/infra-config.test.ts).
- **D5-3 — zod somente em build; guards puros no cliente.** Ilhas importam apenas **tipos** de `content-schemas`; validação de runtime em `study-guards.ts`; rótulos em `catalog.ts`. *Fonte:* [`src/lib/content-schemas.ts`](../../src/lib/content-schemas.ts), [`CHANGELOG.md`](../../CHANGELOG.md).
- **D5-4 — Glossário com fonte única.** Verbetes resolvem **somente** pela content collection `glossario` (data file legado removido; 100% de sobreposição, nenhuma perda de conteúdo). *Fonte:* [`src/components/Termo.astro`](../../src/components/Termo.astro), [`tests/unit/content-repository-integrity.test.ts`](../../tests/unit/content-repository-integrity.test.ts).
- **D5-5 — Paridade de schemas site ↔ CMS é travada por fixture no CI.** Divergência entre os dois repos falha o build. *Fonte:* [`tests/unit/author-ref-parity.test.ts`](../../tests/unit/author-ref-parity.test.ts).
- **D5-6 — O harness de E2E replica o `_headers` de produção.** `scripts/serve-dist.mjs` aplica os headers reais para que CSP/segurança sejam testadas *in situ*. *Fonte:* [`scripts/serve-dist.mjs`](../../scripts/serve-dist.mjs), [`docs/DEPLOY.md`](../DEPLOY.md) §8.1.

---

## 4. Operações (previews e Cloudflare Access)

- Os **previews de PR** foram implementados nesta fase (`2d4aa63` — `wrangler versions upload` + URL comentada no PR) e o modelo de segurança foi documentado (`8c11ce3` — [`docs/DEPLOY.md`](../DEPLOY.md) §5).
- A **proteção dos previews por Cloudflare Access** (issue `estudemarxismo/site#50`) foi concluída **no encerramento desta fase/janela** (17/12/2026) — evidência: preview anônimo → **HTTP 302** para o login do Cloudflare Access; produção → **HTTP 200** (pública preservada). O detalhamento operacional está no handoff da fase irmã: ver **HANDOFF_FASE_6_RELEASE_E_IMAGENS.md**, §3.

---

## 5. Lições Aprendidas na Fase 5

1. **CSP × WebAssembly.** Ferramentas que compilam WASM no cliente (Pagefind, `sql.js`, etc.) exigem `'wasm-unsafe-eval'`; a falha só aparece **em produção** (a `preview` local do Astro não aplica `_headers`). Por isso o harness de E2E passou a replicar o `_headers` real — sem isso, a regressão não é detectável em teste local.
2. **Bundles "mortos" gerados por CLI de terceiros.** O CLI do Pagefind emite incondicionalmente bundles de UI prontos (`pagefind-ui.*`, `pagefind-component-ui.*`) que o pipeline **não** referencia. Como são comprovadamente mortos, um passo pós-build com allowlist explícita os remove sem risco.
3. **Verificação por estado, não por *timeout*.** A flakiness do acordeão da Home foi eliminada substituindo `waitForTimeout` por esperas por estado (`#35`) — reduz o tempo de suíte e torna o E2E determinístico.
4. **Paridade entre repos via fixture, não via prosa.** O alinhamento `site` ↔ CMS de `authorRefSchema.nome` só ficou confiável quando virou um **teste** com golden cases (`#37`).

---

## 6. Estado Final da Suíte de Qualidade (17/12/2026, sobre `e176994`)

Executado localmente nesta data (Windows, Node.js `26.14.0`, npm `11.6.2`):

- **`npm run lint`:** 0 erros, 0 avisos.
- **`npm run check`** (`astro check`): **162 arquivos**, 0 erros / 0 avisos / 0 hints.
- **`npm test`** (`Vitest`): **32 arquivos · 193/193 testes passando**.
- **`npm run build`:** **50 páginas** estáticas + índice Pagefind (31 páginas indexadas, 6 filtros) + poda de 6/6 bundles de UI mortos (381,8 KB).
- **`npm run test:e2e`** (`Playwright`, chromium): **113/113 passando**.

---

## 7. Como Verificar (reprodutível)

Pré-requisitos: `npm install` (Node `.node-version = 26`). Suite padrão:

```bash
npm run lint       # ESLint + Astro + jsx-a11y
npm run check      # astro check (tipos +Content Collections)
npm test           # Vitest (unit/componentes)
npm run build      # build estático + Pagefind
npm run test:e2e   # Playwright + axe-core (sobe o harness scripts/serve-dist.mjs na porta 4322)
```

Pontos específicos desta fase:

- **CSP/WASM (P0):** inspecione `public/_headers:7` (deve conter `'wasm-unsafe-eval'` e **não** `'unsafe-eval'`) e rode `npm test -- tests/unit/infra-config.test.ts tests/unit/csp-pagefind-contract.test.ts`; a prova *end-to-end* é `npm run test:e2e -- tests/e2e/search-csp.spec.ts` (busca real sob a CSP do harness).
- **Busca (filtros):** `npm run test:e2e -- tests/e2e/search-pagefind.spec.ts`; UI: `/` → `⌘K`/`Ctrl+K` → filtros **Período** e **Tempo de leitura**.
- **Lighthouse:** `npm run build && npx @lhci/cli autorun` (perfil mobile/throttled); referência de thresholds em [`lighthouserc.json`](../../lighthouserc.json) e [`docs/DEPLOY.md`](../DEPLOY.md) §6.
- **PWA áudio offline:** `npm run test:e2e -- tests/e2e/pwa-audio-offline.spec.ts`.
- **Produção:** <https://estudemarxismo.com.br> (cloudflare Workers Static Assets).

---

## 8. Pendências / Backlog (aberto)

- **`#28`** — `[Futuro]` Atalho `destacar_na_timeline` no frontmatter de textos para popular a Linha do Tempo automaticamente. *(aberta, sem milestone)*
- **`#29`** — `[Futuro]` Documentação técnica completa da arquitetura e do código-fonte. *(aberta, sem milestone; parcialmente endereçada por `docs/RECONSTRUCAO.md` na Fase 6)*
- Segue a Fase **6** (release, imagens, documentação replicável) — ver [`HANDOFF_FASE_6_RELEASE_E_IMAGENS.md`](HANDOFF_FASE_6_RELEASE_E_IMAGENS.md).
- Infra de CMS (fora deste repo): `estudemarxismo/cms`.
