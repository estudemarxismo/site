# Guia de Deploy e Operação — Cloudflare Workers (Static Assets)

> ⚠️ **DOCUMENTO DESATUALIZADO (16/12/2026).** O modelo de deploy descrito abaixo — conexão via **Workers Builds** no painel da Cloudflare — foi **descontinuado**. O **modelo oficial** passou a ser **GitHub Actions → Cloudflare Workers**, documentado em [`docs/DEPLOY.md`](./DEPLOY.md), que é a **fonte única da verdade**. As seções 2 (domínio/SSL) e 3 (interruptor de manutenção) deste guia continuam úteis como referência operacional; a **Seção 1 não deve mais ser executada**.

Este guia documenta a publicação gratuita e contínua do `estudemarxismo.com.br` no **Cloudflare Workers Static Assets** via **Workers Builds** (sem Worker script, sem adapter `@astrojs/cloudflare`, sem recursos pagos/descontinuados).

---

## 1. Conectar o Repositório ao Cloudflare Workers Builds

1. Acesse o painel da Cloudflare → **Workers & Pages** → **Create** → **Import a repository**.
2. Selecione `estudemarxismo/site`.
3. Configure o build:
   - **Project name:** `estudemarxismo` (mesmo nome de [`wrangler.jsonc`](../wrangler.jsonc))
   - **Production branch:** `main`
   - **Build command:** `npm ci && npm run build`
   - **Deploy command:** `npx wrangler deploy` *(Wrangler 4.x estável; CLI `cf` beta não é usado)*
   - **Node version:** `26` (lido automaticamente de [`.node-version`](../.node-version))
4. Salve e aguarde o primeiro deploy:
   - Push em `main` → publica automaticamente em produção.
   - Branches / Pull Requests → geram **Preview URLs** automáticos para revisão.

---

## 2. Configurações Recomendadas no Domínio (`estudemarxismo.com.br`)

Use apenas recursos **gratuitos e atuais** (não utilizar *Polish* pago, *Auto Minify* descontinuado ou *Page Rules* legado):

- **SSL/TLS:** modo **Full (Strict)** + **Always Use HTTPS** ligado.
- **Speed ▸ Optimization:** **Brotli** ligado + **Early Hints** ligado.
- **Caching ▸ Cache Rules:** os headers `Cache-Control: public, max-age=31536000, immutable` para `/_astro/*` e `/fonts/*` já são servidos automaticamente via [`public/_headers`](../public/_headers).
- **Segurança:** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS e CSP estrito já estão configurados em [`public/_headers`](../public/_headers).

---

## 3. Modo Manutenção Instantâneo em 1 Clique (Opção 1)

A página editorial [`/manutencao`](../src/pages/manutencao.astro) já está publicada no build com `<meta name="robots" content="noindex, nofollow">` e nos 3 temas do Design System.

Para criar o interruptor de manutenção no painel da Cloudflare (grátis):

1. Acesse o domínio `estudemarxismo.com.br` → **Rules ▸ Redirect Rules** → **Create rule**.
2. **Rule name:** `Modo Manutenção (Interruptor)`
3. **When incoming requests match:** Custom filter expression *(sem operador `or`, evitando erro de precedência no editor visual)*:

   ```text
   (http.host in {"estudemarxismo.com.br" "www.estudemarxismo.com.br"}
    and not starts_with(http.request.uri.path, "/manutencao")
    and not starts_with(http.request.uri.path, "/fonts/")
    and not starts_with(http.request.uri.path, "/_astro/")
    and not starts_with(http.request.uri.path, "/brand/")
    and http.request.uri.path ne "/favicon.svg")
   ```

   *(Esse filtro de `http.host` garante que subdomínios administrativos como `central.estudemarxismo.com.br` continuem acessíveis durante a manutenção do site público. Opcional: adicione `and ip.src ne SEU.IP.AQUI` para continuar navegando normalmente no portal enquanto o público vê a tela de manutenção.)*
4. **Then:**
   - **Type:** Static
   - **URL:** `https://estudemarxismo.com.br/manutencao/`
   - **Status code:** `302` *(temporário — protege o SEO das páginas definitivas)*
5. Salve a regra **desligada** (ou ligada enquanto o site estiver em construção). Para ligar ou desligar a qualquer momento, basta clicar no switch da regra (efeito em ~1 segundo, sem rebuild).

### 3.1 Retorno automático de `/manutencao` para a raiz (pedido do dono, 18/12/2026)

A página `/manutencao` é **estática**, então quando a Redirect Rule é desligada quem tinha o link salvo continuaria na tela de manutenção. Para evitar isso, [`src/pages/manutencao.astro`](../src/pages/manutencao.astro) executa um gate mínimo no carregamento (lógica pura em [`src/lib/maintenance-gate.ts`](../src/lib/maintenance-gate.ts)):

- `GET https://central.estudemarxismo.com.br/api/maintenance/state` (`cache: 'no-store'`, timeout de **1,5s**) — contrato do backend `{ enabled: boolean | null, configured: boolean, error? }`, `Cache-Control: 15s`.
- `enabled === false` ⇒ `location.replace('/')` (substitui a entrada do histórico, então o "voltar" não recoloca o visitante na página de manutenção).
- `enabled === true` ⇒ permanece na tela.
- **Fail-open:** HTTP de erro, timeout, falha de rede, `enabled === null` (não configurado) ou payload inesperado ⇒ permanece na página. Nunca há laço de redirecionamento, mesmo com o CMS fora do ar.

Consequências operacionais:

- **Nunca cacheada em nenhuma camada (regra permanente).** Como a página decide no cliente, uma
  cópia antiga prenderia o visitante numa manutenção já desligada — foi o bug de 18/12/2026
  (redirecionava só com `Ctrl+Shift+R`, porque só o hard reload contornava o Service Worker).
  O Service Worker (`public/sw.js`, `RUNTIME_STATE_ROUTE_RE`) trata `/manutencao` como
  **network-only** (nunca lê nem grava no cache; sem rede entrega `/offline/`) e o
  [`public/_headers`](../public/_headers) envia `Cache-Control: no-store` para `/manutencao` e
  `/manutencao/*`. O `CACHE_VERSION` do SW foi bumpado (`v3` → `v4`) para descartar caches antigos
  que ainda tivessem a página sem o gate. **Ao criar outra rota sensível a estado em runtime,
  repita o padrão** (ver [`DEPLOY.md` §7.1](./DEPLOY.md)).
- A pintura da página só é liberada quando o gate decide (`data-maintenance-gate="pending"` +
  script inline no `<head>`; teto de segurança de 2,5s), então não há *flash* da tela de
  manutenção para quem já deveria estar na raiz.
- A CSP em [`public/_headers`](../public/_headers) libera `https://central.estudemarxismo.com.br` **apenas** em `connect-src` (nenhum outro host foi ampliado). O teste `tests/unit/maintenance-gate.test.ts` trava esse contrato.
- Em E2E o endpoint é sempre mockado (`tests/e2e/manutencao-redirect.spec.ts`), então a suíte não depende da API real nem da rede do runner. O mesmo arquivo cobre o bypass do Service Worker (cópia velha envenenada no cache + visita normal ⇒ redireciona).
