---
feature: site-publico
issue: "N/A (portal público; refs site#20 e site#50)"
range: 43f844c0c07c3ccfc46d8ec54b73cb693cda48cfe86c7ac33b671cd38beff689..43f844c0c07c3ccfc46d8ec54b73cb693cda48cfe86c7ac33b671cd38beff689
reviewed_at: 2026-12-20T04:30:00-03:00
verdict: REPROVADO
rounds: 1
findings:
  bloqueante: 0
  alto: 2
  medio: 0
  sugestao: 1
checks:
  tests: PASS
  lint: PASS
  semgrep: N/A
  trivy: N/A
  gitleaks: N/A
fechados:
  - achado: S1
    commit: 6e04b90
    teste: tests/unit/json-ld-serialization.test.ts + gate scripts/check-published-html.mjs
  - achado: S2
    commit: 6e04b90
    teste: tests/unit/content-sanitize.test.ts + tests/e2e/xss-hardening.spec.ts
---

# Review — site-publico (headers, zero cookies/externos, CC BY-SA e superfície do Worker)

- **Spec:** não há spec de feature para o portal; a política aplicável é `docs/POLITICA_VERSOES_SEGURANCA.md` (§4 e §9) e `docs/DEPLOY.md` (§5 previews, §7 rotas de estado). Referências de issue: `site#20` (privacidade by design) e `site#50` (previews protegidos).
- **Issue:** `N/A` — review de estado do portal; refs `site#20` e `site#50` (ambas fechadas).
- **Range congelado:** `43f844c0c07c3ccfc46d8ec54b73cb693cda48cfe86c7ac33b671cd38beff689..43f844c` (retro-review **pontual**: o objeto é o código em produção no SHA; não há diff de feature — `main` é o mesmo SHA nas duas pontas).
- **Revisor:** @sec · **Rodada:** `1` · **Data:** `20/12/2026`
- **Tipo:** **retro-review** (site estático já em produção; veredito vale para o `main@43f844c`).

> **Veredito: `REPROVADO`** — 0 `[BLOQUEANTE]`, **2 `[ALTO]`** e 1 `[SUGESTÃO]` com card. A postura de privacidade e de borda está **correta**: headers completos, zero cookies, zero scripts externos no HTML publicado, previews atrás do Access e conteúdo sob CC BY-SA com atribuição. O bloqueio é de **XSS armazenado no pipeline editorial**: o JSON-LD e o corpo MDX são renderizados sem escape/sanitização e a CSP libera script inline. Os dois achados foram **reproduzidos com build real** (probe em worktree descartável).

## Checks determinísticos

Executados no worktree `t_eec2c625`, branch `docs/reviews-retro3-t_eec2c625`, cujo **código é byte-idêntico** ao `main@43f844c` (`git diff 43f844c HEAD -- src public scripts astro.config.mjs package.json` → vazio). `node_modules` instalado com `npm ci` no próprio worktree.

| Check | Comando · versão | Saída (exit · contagem) | SHA |
| :--- | :--- | :--- | :--- |
| Testes | `npm test` · vitest `5.1.2` | `exit 0 · 40 arquivos / 252 passed · 2 skipped` | `43f844c` |
| Lint | `npm run lint` · eslint `10.16.0` | `exit 0 · 0 erros` | `43f844c` |
| Check | `npm run check` · astro `7.4.14` | `exit 0 · 176 arquivos · 0 errors / 0 warnings / 0 hints` | `43f844c` |
| Build | `npm run build` · astro + pagefind | `exit 0 · 33 páginas indexadas` | `43f844c` |
| Markdown | `npx -y markdownlint-cli2@0.24.2 --no-globs --config ../cms/.markdownlint-cli2.jsonc` | `exit 0 · 2 arquivos · 0 issues` (review + índice; site não tem config própria — caveat v2) | `43f844c` |
| Semgrep | — | `N/A — não instrumentado no repo (card t_f0e171f1)` | `43f844c` |
| Trivy | — | `N/A — não instrumentado no repo (card t_f0e171f1)` | `43f844c` |
| Gitleaks | `gitleaks git --redact --exit-code 1` · `v8.30.1` | `exit 0 · 139 commits · no leaks found` | `43f844c` |

**E2E/Lighthouse:** não rodados nesta rodada (PR docs-only; o job de E2E/A11y x2 e o Lighthouse CI rodam em PR de código no repo `site`). O build local e o HTML gerado foram usados para o probe de XSS.

## Verificação ao vivo (produção, 20/12/2026)

```text
$ curl -sSI https://estudemarxismo.com.br/
HTTP/1.1 200 OK
strict-transport-security: max-age=31536000; includeSubDomains; preload
content-security-policy: default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; media-src 'self'; frame-src https://www.youtube-nocookie.com; connect-src 'self' https://cloudflareinsights.com https://central.estudemarxismo.com.br; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
x-frame-options: DENY
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
# nenhum Set-Cookie na resposta
```

- **HTML da home:** hosts externos encontrados apenas em **links** (`github.com`, `creativecommons.org`, `www.marxists.org`, `schema.org`); nenhum `<script src="https://…">` de terceiro e **nenhum beacon** do Cloudflare Insights (o token `PUBLIC_CF_WEB_ANALYTICS_TOKEN` não está setado no build de produção).
- **Preview:** `curl -sSI https://099ea8bc-estudemarxismo.pspontes.workers.dev/` → `302 Found` com `Location: https://estudemarxismo.cloudflareaccess.com/...` e `Www-Authenticate: Cloudflare-Access` — rascunho de PR **não** é público (issue #50 fechada com evidência).
- **Service Worker:** cacheia só assets próprios (`/_astro`, `/fonts`, `/brand`, `/icons`, `/pagefind`, áudio) e nunca `/manutencao` (`public/sw.js:1-45`).

## Rodadas

### Rodada 1 — 2026-12-20 — `REPROVADO`

| # | Severidade | Local (`Arquivo:linha`) | Achado | Evidência |
| :--- | :--- | :--- | :--- | :--- |
| S1 | `[ALTO]` | `src/layouts/BaseLayout.astro:68-70`; `src/pages/estudo/[...slug].astro:118-133`; `src/pages/analises/[...slug].astro:76-91`; `public/_headers:7` | **XSS armazenado no JSON-LD.** O bloco `<script type="application/ld+json">` é emitido com `set:html={JSON.stringify(schema)}`. `JSON.stringify` **não escapa `<`**, e `titulo`/`resumo`/`autor` vêm do conteúdo editorial. Um título com `</script><script>…</script>` fecha o bloco e executa; a CSP permite porque tem `script-src 'unsafe-inline'`. Pré-condição: conta autenticada que consiga publicar (`revisor`/`webmaster`; o `escritor` depende de um publisher). Impacto: script arbitrário em página pública para todos os visitantes; o site guarda progresso/anotações em `localStorage`, que o script pode ler e exfiltrar via navegação. | Probe: arquivo MDX temporário com `titulo: 'Probe </script><script>document.documentElement.dataset.xss="1"</script> …'` → `npm run build` → `dist/analises/probe-xss-t_eec2c625/index.html` contém `"headline":"Probe </script><script>document.documentElement.dataset.xss=…"` **literal** dentro do JSON-LD. Arquivo removido antes do commit; `git status` limpo. |
| S2 | `[ALTO]` | `src/pages/estudo/[...slug].astro:171`; `src/pages/analises/[...slug].astro:133`; `public/_headers:7` | **XSS armazenado no corpo MDX.** O corpo do artigo é renderizado por `<Content />` sem sanitização; um `<script>` no MDX vai para o HTML final. A CSP `'unsafe-inline'` permite a execução. A pré-condição é a mesma de S1; a diferença é que o sink é o **corpo** (o editor rico/API aceita `bodyMdx` como string). | Probe: mesmo arquivo temporário com `<script>document.documentElement.dataset.bodyxss=1</script>` no corpo → build → `dist/analises/probe-xss-t_eec2c625/index.html` contém `…dataset.bodyxss=1</script></div>` **literal**. Removido em seguida. |
| S3 | `[SUGESTÃO]` | `public/_headers:7`; `src/layouts/BaseLayout.astro:43,71-78` | **CSP mais frouxa que o necessário e allowlist sem uso.** `script-src` tem `'unsafe-inline'` (necessário hoje pelos 2 scripts inline de tema/SW) e libera `static.cloudflareinsights.com`; `connect-src` libera `cloudflareinsights.com`, mas o beacon só é emitido se `PUBLIC_CF_WEB_ANALYTICS_TOKEN` estiver setado — no HTML ao vivo ele não aparece. Faltam `Cross-Origin-Opener-Policy` e `Cross-Origin-Resource-Policy`. | HTML ao vivo sem `static.cloudflareinsights.com/beacon.min.js`; `BaseLayout.astro:43` lê a env e `:71` só renderiza quando ela existe. |

**Antes → correção proposta** (retro-review sem fix nesta rodada):

| # | Antes | Correção proposta (card) |
| :--- | :--- | :--- |
| S1 | `set:html={JSON.stringify(schema)}` | Escapar `<` (`JSON.stringify(schema).replace(/</g, '\\u003c')`) e teste com `</script>` no título (`t_8dbea73b`) |
| S2 | `<Content />` sem sanitização | Sanitizar/negar HTML cru no MDX (`rehype-sanitize`/allowlist) e bloquear `<script>`/`on*` (`t_8dbea73b`) |
| S3 | `'unsafe-inline'` + allowlist do Insights | Hashes/nonce para os scripts inline; remover a allowlist do Insights se o token ficar vazio (ou documentar o analytics); adicionar COOP/CORP (`t_e557fb7e`) |

## Fechados

Correções entregues pelos cards `t_8dbea73b` (S1/S2) e `t_e557fb7e` (S3) — @dev, 20/12/2026. **O
veredito não muda aqui**: a rodada de re-review do `@sec` é que reabre o gate.

| Achado | Commit | Teste |
| :--- | :--- | :--- |
| S1 — XSS no JSON-LD (`set:html`/`JSON.stringify` sem escape) | `6e04b90` | `tests/unit/json-ld-serialization.test.ts` (payload `</script><script>…</script>` no título: escape `\u003c`, `JSON.parse` íntegro e render do `JsonLd.astro`) + gate `scripts/check-published-html.mjs` (JSON-LD com `<` derruba o build) |
| S2 — XSS no corpo MDX (`<Content />` sem sanitização) | `6e04b90` | `tests/unit/content-sanitize.test.ts` (pipeline real do `satteri`: `<script>`, `on*`, `javascript:`, allowlist de componentes e os 54 arquivos do acervo) + `tests/e2e/xss-hardening.spec.ts` (documento vivo) |
| S3 — CSP `'unsafe-inline'`, allowlist morta do Insights, COOP/CORP | `a80302d` | `script-src` sem `'unsafe-inline'` e com 10 hashes sha256 derivados do `dist` (`tests/unit/csp-headers.test.ts`: conjunto CSP = `scripts/allowed-inline-scripts.json`, COOP/CORP `same-origin`, helpers de regeneração e `cspCoverageProblems`); gate de build compara CSP ↔ `dist` (inline novo sem hash, hash órfão e `'unsafe-inline'` derrubam `npm run build`); `tests/e2e/csp-inline-hashes.spec.ts` roda o `dist` sob o `_headers` real: 5 páginas sem violação de CSP com tema/SW/ilhas vivos, busca Pagefind/WASM funcionando e `<script>` inline injetado **bloqueado** |

**Evidência de fechamento (probe com build real, Chromium via Playwright).** Artigo temporário com `titulo: 'Probe </script><script>document.documentElement.dataset.xss=1</script>'` e `<script>document.documentElement.dataset.bodyxss=1</script>` + `<img onerror>` no corpo:

| Estado | `dataset.xss` | `dataset.bodyxss` | `<script>` em `.reading-prose` | atributos `on*` |
| :--- | :--- | :--- | :--- | :--- |
| Antes (`43f844c`) | `"1"` (executou) | `"1"` (executou) | 1 | 1 |
| Depois (`6e04b90`) | ausente | ausente | 0 | 0 |

No build corrigido, o JSON-LD sai como `"headline":"Probe \u003c/script\u003e\u003cscript\u003e…"` (JSON válido, sem `<`) e o `<script>`/`<img onerror>` do corpo não chegam ao HTML. O arquivo de probe foi removido antes do commit (`git status` limpo) e o gate de build passou nas 51 páginas.

**Evidência do S3 (CSP por hash — build real em Chromium, commit `a80302d`).** 51 páginas, 10 scripts inline (anti-FOUC, registro do SW e loaders do Astro) → 10 tokens `'sha256-…'` em `script-src`, **zero** `'unsafe-inline'`. O harness `scripts/serve-dist.mjs` serve o `dist` com o `_headers` real (o mesmo da edge):

| Prova (Playwright) | Resultado medido |
| :--- | :--- |
| Inline desconhecido bloqueado | `page.addScriptTag('…dataset.injected="1"')` → violação `script-src-elem` (`blockedURI: inline`), `dataset.injected` **ausente** |
| JSON-LD intacto sem hash | 1–2 blocos `application/ld+json` por página, texto íntegro, **nenhuma** violação (data block não é avaliado pelo `script-src`) |
| Tema / Service Worker / hidratação | `documentElement.dataset.theme = "papel"`, SW registrado com scope `/`, 4–16 ilhas hidratadas |
| Busca Pagefind (WASM) | `data-search-engine="pagefind"`, 15 resultados para `capital`, sem violação |
| Páginas exercitadas | `/`, `/analises/como-ler-o-capital/`, `/glossario/`, `/estudo/`, `/manutencao/` |

Prova de não-vacuidade (mutação reversa, mesmo build): (1) hash do script de tema removido → gate **vermelho** (`script inline do dist sem hash na CSP`) e E2E falha com `dataset.theme = null` (script realmente bloqueado); (2) CSP frouxa (sem hashes, com `'unsafe-inline'`) → `addScriptTag` **executa** e o E2E de injeção falha; (3) `'unsafe-inline'` reintroduzido junto dos hashes → gate vermelho (o navegador ignora o keyword quando há hash — CSP3 —, então o gate guarda a clareza da diretiva).

## Pendências

| # | Severidade | Descrição | Card | Dono |
| :--- | :--- | :--- | :--- | :--- |
| P1 | `[ALTO]` | XSS armazenado via JSON-LD (`set:html` sem escape) e corpo MDX sem sanitização, com CSP `unsafe-inline` — **corrigido em `6e04b90`**, aguardando re-review | `t_8dbea73b` | @dev |
| P2 | `[SUGESTÃO]` | CSP: hashes em vez de `unsafe-inline`; allowlist do CF Insights sem uso; COOP/CORP — **resolvido em `a80302d`**, aguardando re-review | `t_e557fb7e` | @dev |

## LGPD

| # | Item | Resultado | Evidência / motivo do N/A |
| :--- | :--- | :--- | :--- |
| 1 | Base legal e finalidade | `N/A` | O portal não coleta dado pessoal no servidor: não há cadastro, login, formulário ou cookie. Preferências, progresso e notas ficam no `localStorage`/IndexedDB do próprio navegador (`src/pages/privacidade/index.astro:31-40`; `src/lib/study-storage.ts`). |
| 2 | Minimização | `N/A` | Nada é enviado ao servidor; o único estado é local e o usuário controla o conteúdo. |
| 3 | PII em logs/URLs | `OK` | Não há cookies (`grep document.cookie` → 0; `Set-Cookie` ausente na resposta ao vivo). O site não tem backend que logue query; a única chamada externa é o estado de manutenção (`GET central…/api/maintenance/state`, sem credenciais, CORS `*`, booleano público). Fontes e YouTube são locais/click-to-load. |
| 4 | Dado de menor | `N/A` | Sem cadastro/login; nenhuma coleção editorial coleta dado de criança/adolescente. O conteúdo é educacional e a idade não é campo de nenhum schema. Qualquer mudança que passe a coletar dado de menor escala ao PO antes do gate. |
| 5 | Retenção e descarte | `N/A` | O dado local é do usuário; `LocalDataPanel` exporta (`.json`/`.md`) e apaga com um clique (`src/pages/privacidade/index.astro:48-70`). Não há retenção no servidor. |
| 6 | Direitos do titular | `OK` | Acesso/portabilidade e eliminação estão implementados no painel local; a política pública declara zero contas e zero tracking. |
| 7 | Fixtures e ambientes não-produção | `OK` | E2E usa conteúdo sintético e servidor local; nenhum dado pessoal real em fixture ou em `src/content`. |

**Impacto LGPD dos achados:** S1/S2 permitem que um script leia `localStorage` (progresso, grifos e anotações do visitante) e navegue para fora com os dados na URL. Não há cookie de sessão para roubar, mas o dado local é pessoal — o XSS é também um risco de LGPD, não só de integridade do site.

## STRIDE

`risco_efetivo: alto` (superfície pública + pipeline de conteúdo) → STRIDE completo.

| Categoria | Ameaça | Mitigação verificada | Evidência (`path:line`) / teste | Situação |
| :--- | :--- | :--- | :--- | :--- |
| **S** — Falsificação (Spoofing) | Se passar pelo CMS/site para publicar; sequestrar preview. | O site é estático, sem autenticação; o CMS fica atrás do Cloudflare Access (review de auth) e as previews exigem Access (`302` verificado). O deploy de produção só roda no `main` com CI. | `wrangler.jsonc`; `.github/workflows/preview.yml:22`; `curl` da version URL → `302` | `OK`. |
| **T** — Adulteração (Tampering) | Injetar HTML/JS no conteúdo publicado (título ou corpo) e alterar a página de todos os visitantes. | **Não há sanitização** do conteúdo no build; a CSP permite script inline. | `BaseLayout.astro:68-70`; `estudo/[...slug].astro:171`; `analises/[...slug].astro:133`; `_headers:7`; probes S1/S2 | **Achados S1/S2**. |
| **R** — Repúdio (Repudiation) | Negar que publicou/alteou conteúdo. | Toda publicação passa por PR no GitHub (branch + commit + merge) e o CMS audita o publish; o site não tem ação de usuário anônima. | `docs/DEPLOY.md`; review de publish (PR #94); `publish_requests` no CMS | `OK`. |
| **I** — Vazamento (Information disclosure) | Ler dado pessoal do visitante (localStorage) via script injetado; vazar rascunho por preview. | Sem cookies/analytics; preview protegida. **Ressalva:** S1/S2 dão leitura do `localStorage`. | `src/lib/study-storage.ts`; `src/pages/privacidade/index.astro`; `curl` da preview | **Achados S1/S2** (dado local). |
| **D** — Negação de serviço (Denial of service) | Derrubar o site ou inflar build/deploy. | Worker de assets estáticos no edge da Cloudflare; sem compute próprio; build roda no CI com timeout; preview de PR não afeta produção. | `wrangler.jsonc` (assets only); `.github/workflows/{ci,deploy,preview}.yml` | `OK`. |
| **E** — Elevação de privilégio (Elevation of privilege) | Sair do papel de conteúdo para o de administrador do site. | O site não tem papéis; o CMS é outro domínio/credencial; previews exigem Access. Um editor não ganha admin do Worker por publicar conteúdo. | `wrangler.jsonc`; Access previews; review de auth (RBAC) | `OK` (o impacto do S1/S2 é XSS, não elevação no CMS). |

## Superfície de ataque do Worker

- **Modelo:** `wrangler.jsonc` declara **apenas** `assets.directory: ./dist` (`not_found_handling: 404-page`, `html_handling: auto-trailing-slash`); **não há `main`/Worker script**, SSR, Durable Objects, KV, R2 ou binding. A superfície de execução no edge é a de assets estáticos da Cloudflare.
- **Rotas dinâmicas:** só `src/pages/api/search-fallback.json.ts`, que é **gerado no build** (JSON estático) e `robots.txt.ts`/`rss.xml.ts` (build-time). Não há endpoint que leia query/body em runtime.
- **Headers:** `public/_headers` cobre `/*` com CSP (script por hash, sem `'unsafe-inline'`), HSTS (1 ano, subdomínios, preload), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` e `frame-ancestors 'none'`. Rotas de estado (`/manutencao`, `/sw.js`) têm cache explícito. A verificação ao vivo confirma os headers iguais aos do repositório (S3 entregue em `a80302d`; a rodada de re-review confirma na edge).
- **Previews:** workflow só para PR do próprio repo (`preview.yml:22`) e a version URL responde `302` para o login do Access (verificado anonimamente).
- **Terceiros:** YouTube só em `iframe` `youtube-nocookie.com` **após clique** (`MediaLightbox.tsx:28,67`); fontes self-hosted; nenhum analytics no HTML ao vivo. Os hosts do Cloudflare Insights **saíram** da CSP (`script-src`/`connect-src`, commit `a80302d`): o beacon só existe com `CF_WEB_ANALYTICS_TOKEN` e o gate de build exige token + hosts + declaração em `/privacidade/` juntos.
- **Persistência local:** `localStorage`/`sessionStorage`/IndexedDB para tema, preferências e progresso; nenhum `document.cookie`. O Service Worker cacheia apenas assets próprios e nunca rotas de estado.

## Conteúdo público e licença (CC BY-SA 4.0)

- **Acervo:** 54 arquivos em `src/content` — 43 `fonte_origem: autoral`, 10 `mia`, 1 `outro`; **todos** com `licenca: 'CC BY-SA 4.0'` e `revisao_direitos_autorais: true`.
- **MIA:** os 10 arquivos MIA têm `fonte_url`; o schema do shared exige crédito a tradutor/transcritor para MIA + CC BY-SA e o publish bloqueia sem ele (review de copyright).
- **Atribuição renderizada:** `ReadingLayout.astro:452-500` mostra fonte (com link), tradução/edição, transcrição MIA e licença com link para a Creative Commons; `/sobre/` e a página inicial declaram o projeto como CC BY-SA 4.0.
- **Sem PII no acervo:** `grep -rn "copyrightReviewed" src/content` → 0; não há nome/e-mail de revisor no conteúdo publicado.

## Escopo verificado (o que foi lido)

`public/_headers` (integral), `wrangler.jsonc`, `astro.config.mjs`, `package.json`, `src/layouts/BaseLayout.astro` (integral), `src/layouts/ReadingLayout.astro` (foco `:85-100,450-500`), `src/pages/estudo/[...slug].astro`, `src/pages/analises/[...slug].astro`, `src/pages/privacidade/index.astro` (integral), `src/pages/404.astro`, `src/pages/manutencao.astro`, `src/lib/maintenance-gate.ts`, `src/components/islands/MediaLightbox.tsx`, `src/components/islands/VideoCard.tsx`, `src/lib/study-storage.ts`, `src/lib/search.ts`, `src/content.config.ts`, `public/sw.js` (cabeçalho), `.github/workflows/{ci,deploy,preview}.yml`, acervo `src/content` (54 arquivos: licença/origem/MIA), build `dist` (probe de XSS em worktree descartável, removido), produção `https://estudemarxismo.com.br/` (headers e HTML) e version URL de preview (302 Access).
