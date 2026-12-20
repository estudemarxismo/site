# Segurança do conteúdo editorial (XSS no build)

Como o portal impede que HTML/JS injetado no acervo (ou publicado pelo CMS) chegue
executável à página. Origem: achados **S1/S2** do review
[`site-publico-review.md`](./reviews/site-publico-review.md) (card `t_8dbea73b`).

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
4. **E2E** — `tests/e2e/xss-hardening.spec.ts` valida o documento vivo: JSON-LD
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
Se o build acusar `script inline desconhecido`:

1. **revise o HTML** (`dist/<rota>/index.html`) e confirme que o script novo é seu
   (ex.: um island/loader novo) e não conteúdo editorial;
2. rode `node scripts/check-published-html.mjs --update` e commite o JSON.

Nunca rode `--update` sem revisar: ele transformaria o payload em "esperado".

## Por que a CSP ainda tem `script-src 'unsafe-inline'`

O Astro emite scripts inline próprios (anti-FOUC de tema/leitura, registro do Service
Worker e loaders de hidratação das islands `client:*`), e não há servidor para injetar
nonce em asset estático na Cloudflare. Hashes de CSP exigiriam gerar a diretiva a
partir do HTML final (ou usar a CSP experimental do Astro) — trabalho rastreado no card
`t_e557fb7e` (S3 do review), junto com `Cross-Origin-Opener-Policy`,
`Cross-Origin-Resource-Policy` e a allowlist do Cloudflare Insights sem uso.

Enquanto isso, `'unsafe-inline'` continua necessário, mas deixou de ser explorável
pelos sinks acima: conteúdo editorial não chega mais ao HTML como marcação.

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
