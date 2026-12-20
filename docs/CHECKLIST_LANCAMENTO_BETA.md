# Checklist de Lançamento Soft Beta — `estudemarxismo.com.br`

Este guia operacional reúne os passos finais da **Issue `#17`** para publicar `https://estudemarxismo.com.br` em produção com Cloudflare Workers (Static Assets), monitoramento privado sem cookies e sessão piloto com leitores.

---

## 1. Deploy Automático no Cloudflare Workers (Static Assets)

> **Modelo oficial de deploy:** [`docs/DEPLOY.md`](./DEPLOY.md) (GitHub Actions → Cloudflare Workers). Este checklist repete apenas os passos operacionais; em caso de divergência, o `DEPLOY.md` é a fonte da verdade.

O projeto já possui [`wrangler.jsonc`](../wrangler.jsonc), [`public/_headers`](../public/_headers) e o workflow [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml).

1. No painel da **Cloudflare**, crie um API Token com permissão `Account: Workers Scripts: Edit` e `Zone: Workers Routes: Edit`.
2. No repositório GitHub (`Settings → Secrets and variables → Actions`):
   - **Secrets:**
     - `CLOUDFLARE_API_TOKEN`
     - `CLOUDFLARE_ACCOUNT_ID`
   - **Variables:**
     - `ENABLE_CLOUDFLARE_DEPLOY` = `true`
3. Execute manualmente o workflow **Deploy — Cloudflare Workers (Static Assets)** (ou faça um push na `main`) para publicar o Worker `estudemarxismo`.
4. Também é possível publicar localmente após autenticar com `npx wrangler login` e rodar `npm run build && npx wrangler deploy`.

---

## 2. Domínio Customizado & SSL Full (Strict)

1. No painel da Cloudflare, acesse **Workers & Pages → `estudemarxismo` → Settings → Domains & Routes**.
2. Adicione os **Custom Domains**:
   - `estudemarxismo.com.br`
   - `www.estudemarxismo.com.br` *(com regra de redirecionamento 301 para o domínio raiz `estudemarxismo.com.br`)*
3. Em **SSL/TLS → Overview**, confirme o modo **Full (strict)** e habilite **Always Use HTTPS**.
4. Valide após propagação:
   - `https://estudemarxismo.com.br/` carrega com HTTPS válido e headers de segurança (`CSP`, `HSTS`, `X-Frame-Options: DENY`).
   - `https://estudemarxismo.com.br/robots.txt`, `/sitemap-index.xml`, `/rss.xml` e `/og/atlas-dialetico.png` respondem `200`.

---

## 3. Cloudflare Web Analytics (Sem Cookies / LGPD Compliant)

1. No painel da Cloudflare, acesse **Analytics & Logs → Web Analytics → Add a site** e cadastre `estudemarxismo.com.br`.
2. Copie o **Beacon Token** gerado e salve na variável de repositório do GitHub `CF_WEB_ANALYTICS_TOKEN` (ou habilite a injeção automática via proxy Cloudflare).
3. Quando `CF_WEB_ANALYTICS_TOKEN` estiver definida no build, [`BaseLayout.astro`](../src/layouts/BaseLayout.astro) injeta automaticamente o script leve `beacon.min.js` **sem cookies nem fingerprinting**.
4. **No mesmo PR:** (a) libere `https://static.cloudflareinsights.com` em `script-src` e `https://cloudflareinsights.com` em `connect-src` de `public/_headers` (sem isso o gate `npm run build` falha — o beacon seria bloqueado pela CSP) e (b) declare o Cloudflare Web Analytics em `/privacidade/`. Ver [`SEGURANCA-CONTEUDO.md`](../docs/SEGURANCA-CONTEUDO.md).

---

## 4. Indexação Acadêmica & Validação de Rich Results

1. Acesse o **Google Search Console**, verifique a propriedade `estudemarxismo.com.br` via registro DNS `TXT` na Cloudflare e envie o sitemap:
   - `https://estudemarxismo.com.br/sitemap-index.xml`
2. Repita o envio do sitemap no **Bing Webmaster Tools**.
3. Valide os dados estruturados JSON-LD no **Google Rich Results Test** usando:
   - `https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/` (`Book` + `BreadcrumbList`)
   - `https://estudemarxismo.com.br/analises/como-ler-o-capital/` (`ScholarlyArticle` + `BreadcrumbList`)
   - `https://estudemarxismo.com.br/trilhas/primeiros-passos/` (`Course` + `BreadcrumbList`)
   - `https://estudemarxismo.com.br/estudantes/faq/` (`FAQPage` + `BreadcrumbList`)

---

## 5. Sessão de Testes com Leitores Piloto

Convidar 3 a 5 estudantes/militantes para testar em desktop e celular (sem instruções prévias):
- [ ] **Descoberta:** Usar o diagnóstico *"Por onde começar?"* e iniciar a primeira leitura recomendada.
- [ ] **Leitura:** Testar troca de tema (`Papel` / `Arquivo` / `Sépia`), `A+`/`A-`, `Exibir Original`, popovers do glossário e leitura em voz alta.
- [ ] **Estudo local-first:** Grifar um trecho, escrever uma nota, concluir um texto e verificar *"Continuar de onde parou"* e exportação de backup `.json`/`.md` em `/privacidade/`.
- [ ] **Navegação:** Testar busca (`Ctrl+K`), Linha do Tempo e Mapa do Conhecimento.
- [ ] Registrar eventuais ajustes como novas Issues no GitHub para a pós-beta.
