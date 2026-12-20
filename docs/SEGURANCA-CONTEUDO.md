# Segurança do conteúdo editorial (XSS no build)

Como o portal impede que HTML/JS injetado no acervo (ou publicado pelo CMS) chegue
executável à página. Origem: achados **S1/S2** do review
[`site-publico-review.md`](./reviews/site-publico-review.md) (card `t_8dbea73b`) e
**S3** (CSP por hash, COOP/CORP e allowlist do Insights — card `t_e557fb7e`).

## Modelo de ameaça

O site é estático, mas o **conteúdo é dado de entrada**: frontmatter (`titulo`,
`resumo`, `autor`, …) e corpo MDX/`.md` chegam pelo CMS via PR. Um ator com conta
que publique (`revisor`/`webmaster`) consegue escrever esse conteúdo; sem sanitização
ele vira HTML executável para **todos** os visitantes, com acesso ao `localStorage`
(progresso de leitura, grifos e anotações — dado pessoal, ver `/privacidade/`).

Dois sinks existiam:

| Sink | Antes | Hoje |
| :--- | :--- | :--- |
| JSON-LD (`<script type="application/ld+json">`) | `set:html={JSON.stringify(schema)}` — `JSON.stringify` não escapa `<`; um `titulo` com `</script><script>…</script>` fechava o bloco | `src/lib/json-ld.ts#serializeJsonLd` escapa `< > & U+2028 U+2029`; `src/components/JsonLd.astro` é o único emissor |
| Corpo (`<Content />`) | `<script>`, `<style>`, `on*` e `javascript:` iam literais para o HTML | plugin `src/lib/content-sanitize.ts` no processor `satteri` (cobre `.md` e `.mdx`) |

## Camadas (defesa em profundidade)

1. **Serialização** — `serializeJsonLd()` é o único caminho para JSON-LD. O valor
   segue JSON válido (`JSON.parse` devolve o objeto), mas sem `<`, `>`, `&`,
   U+2028/U+2029 — não há como fechar a tag.
2. **Sanitização no build** — `createContentSanitizePlugin()` roda em
   `markdown.processor` (`astro.config.mjs`) e aplica **allowlist**:
   - remove `script`, `style`, `iframe`, `object`, `embed`, `form`, `input`, `base`,
     `link`, `meta`, `svg`, `math`, …;
   - remove atributos `on*`, `srcdoc`, `set:html`/`set:text`;
   - neutraliza `javascript:`, `vbscript:` e `data:text/html|javascript` em
     `href`/`src`/…;
   - **falha o build** (com arquivo e nome) para componente/tag MDX fora da
     allowlist, spread de atributos e expressão JS como URL;
   - em `.md`, HTML cru só passa para formatação inline (`br`, `em`, `strong`, …).
3. **Gate de publicação** — `scripts/check-published-html.mjs` roda no fim de
   `npm run build` e inspeciona o `dist` gerado: JSON-LD precisa ser JSON válido
   **sem `<`**, todo `<script>` precisa ser bundle `/_astro/*`, beacon da CSP ou um
   inline **conhecido** (sha256 em `scripts/allowed-inline-scripts.json`), e não pode
   existir `on*=` nem URL executável. A varredura respeita aspas de atributos (um
   título que contém `</script>` em `content="…"` é inerte e não gera falso positivo).
   O mesmo gate compara o `dist` com a **CSP** de `public/_headers` (achado S3): cada
   script inline precisa do seu `'sha256-…'` na diretiva e a CSP não pode listar hash
   que não existe no build.
4. **CSP por hash** — `script-src` não aceita `'unsafe-inline'`: só passam os inline
   com hash conhecido, os bundles `/_astro/*` e o WASM do Pagefind. Um `<script>`
   inline injetado é bloqueado pelo navegador (`tests/e2e/csp-inline-hashes.spec.ts`).
5. **E2E** — `tests/e2e/xss-hardening.spec.ts` valida o documento vivo: JSON-LD
   parseável sem `<`, zero atributos `on*`, zero `<script>` dentro de `.reading-prose`.

## Adicionar componente ou tag ao corpo editorial

A allowlist é intencionalmente fechada — é o que impede conteúdo arbitrário de virar
marcação. Para usar um componente novo no MDX:

1. edite `ALLOWED_MDX_COMPONENTS` (ou `ALLOWED_MDX_HTML_TAGS`) em
   `src/lib/content-sanitize.ts`;
2. adicione o componente em `src/components/` (ou em `src/components/mdx/`);
3. cubra o uso em `tests/unit/content-sanitize.test.ts`.

O build falha com `[content-sanitize] componente "X" não está na allowlist` se você
esquecer o passo 1.

## Regenerar a allowlist de scripts inline

`scripts/allowed-inline-scripts.json` lista o sha256 de cada script inline que o
próprio site emite (anti-FOUC de tema, registro do Service Worker, loaders do Astro).
A **mesma** lista vira os `'sha256-…'` da diretiva `script-src` em `public/_headers`.
Se o build acusar `script inline desconhecido` ou `script inline do dist sem hash na
CSP`:

1. **revise o HTML** (`dist/<rota>/index.html`) e confirme que o script novo é seu
   (ex.: um island/loader novo) e não conteúdo editorial;
2. rode `node scripts/check-published-html.mjs --update` — ele regrava o JSON **e** a
   CSP do `_headers` (o `_headers` de `dist/`, quando existir, também é atualizado);
3. commite os dois arquivos e confira o diff.

Nunca rode `--update` sem revisar: ele transformaria o payload em "esperado".

## CSP: hashes em vez de `'unsafe-inline'` (achado S3)

O site é asset estático: não há servidor para injetar nonce por requisição, então o
caminho para dispensar `script-src 'unsafe-inline'` é liberar por **hash sha256** cada
script inline que o Astro emite — anti-FOUC de tema/leitura, registro do Service Worker
e os loaders de hidratação das islands `client:*`.

- Os 10 scripts inline do build viram 10 tokens `'sha256-…'` em `script-src`
  (`scripts/lib/csp-headers.mjs` converte hex → base64; o gate compara os conjuntos).
- `'wasm-unsafe-eval'` continua (Pagefind compila WASM) e `'unsafe-eval'` nunca entra.
- `<script type="application/ld+json">` **não** precisa de hash: é *data block* (não
  executável) e o navegador não aplica `script-src` a ele — comprovado em Chromium no
  E2E e no probe do card `t_e557fb7e`.
- Pela CSP3, `'unsafe-inline'` é **ignorado** quando a diretiva tem hash; mesmo assim
  o gate reprova o keyword (diretiva ambígua para auditoria e regra não uniforme entre
  engines): `script-src` sem `'unsafe-inline'` é o único estado aceito.

Efeito prático: conteúdo editorial que escape da sanitização ainda chegaria como texto
inerte; um `<script>` inline desconhecido — o payload de um XSS armazenado — passa a ser
**bloqueado pelo navegador**, mesmo com o build comprometido. Defesa em profundidade.

`style-src` mantém `'unsafe-inline'`: o Astro emite `<style>` no documento e o script de
tema/leitura escreve custom properties em `style` — hashear estilo é QoL, não XSS de
script.

## `Cross-Origin-Opener-Policy` / `Cross-Origin-Resource-Policy`

`public/_headers` declara `Cross-Origin-Opener-Policy: same-origin` (isola o
`WindowProxy`: popups/abas de outra origem não alcançam `window.opener`) e
`Cross-Origin-Resource-Policy: same-origin` (nossos recursos não são embutíveis por
outras origens fora de uma requisição no-cors). Coerente com
`frame-ancestors 'none'` + `X-Frame-Options: DENY`. Não há COEP: o site carrega o
`iframe` do `youtube-nocookie.com` **após clique** e COEP quebraria esse caminho.

## Cloudflare Web Analytics (desligado hoje)

O beacon `static.cloudflareinsights.com/beacon.min.js` só é emitido quando
`PUBLIC_CF_WEB_ANALYTICS_TOKEN` existe no build (`BaseLayout.astro`); hoje a variable
`CF_WEB_ANALYTICS_TOKEN` **não** está setada no repositório e o HTML publicado não
carrega o beacon — por isso a CSP **não** libera `static.cloudflareinsights.com`
(`script-src`) nem `cloudflareinsights.com` (`connect-src`). Allowlist sem uso é
superfície de ataque de graça.

Ativar é decisão explícita e exige **três** mudanças no mesmo PR:

1. `CF_WEB_ANALYTICS_TOKEN` como variable do repositório (build injeta o beacon);
2. liberar os dois hosts na CSP (`script-src` e `connect-src`) — o gate de build falha
   com `o beacon ... está no build mas não está liberado` enquanto isso não for feito;
3. declarar o Cloudflare Web Analytics (cookieless, sem fingerprinting) em
   `/privacidade/` (`src/pages/privacidade/index.astro`).

No sentido inverso, se o beacon sumir do build (token removido) e a CSP continuar
liberando os hosts, o gate falha com `allowlist sem uso`.

## Como reproduzir o probe (regressão manual)

```bash
# 1. crie um artigo malicioso (título e corpo com payload)
#    src/content/analises/pt-br/probe-xss.mdx
#    titulo: 'Probe </script><script>document.documentElement.dataset.xss=1</script>'
#    corpo:   <script>document.documentElement.dataset.bodyxss=1</script>
npx astro build
grep -o 'dataset.xss' dist/analises/probe-xss/index.html   # 0 ocorrências
grep -o '</script><script>' dist/analises/probe-xss/index.html | wc -l
node scripts/check-published-html.mjs                      # exit 0
# 2. remova o arquivo e rode o build de novo
```

Com o código anterior a esta correção, o mesmo probe gera
`document.documentElement.dataset.xss === "1"` no navegador e um `<script>` dentro de
`.reading-prose` (ver a rodada de evidências no review).
