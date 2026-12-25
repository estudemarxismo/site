# Handoff — Fase 4: Acessibilidade, SEO, i18n & Lançamento Soft Beta

- **Projeto:** `estudemarxismo.com.br`
- **Fase encerrada:** `Fase 4 — Acessibilidade, SEO, i18n & Lançamento Beta` (Milestone `#5`)
- **Data de conclusão:** 14/12/2026
- **Aprovado por:** Pedro Pontes (`opedropontes`)
- **Handoffs anteriores consultados:**
  - [`docs/handoffs/HANDOFF_FASE_1_FUNDACAO_TECNICA.md`](HANDOFF_FASE_1_FUNDACAO_TECNICA.md)
  - [`docs/handoffs/HANDOFF_FASE_1_5_DESIGN_UI.md`](HANDOFF_FASE_1_5_DESIGN_UI.md)
  - [`docs/handoffs/HANDOFF_FASE_2_CORE_VISUAL.md`](HANDOFF_FASE_2_CORE_VISUAL.md)
  - [`docs/handoffs/HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md`](HANDOFF_FASE_3_CONTEUDO_E_FERRAMENTAS.md)
- **Issues concluídas na Fase 4:** `#15` (Done), `#16` (Done), `#17` (Done)
- **Commits de referência:** `a2400b8`, `1cbb711`, `90ec2c3`, `b82133b`

---

## 1. Inventário de Entregáveis Concluídos

### Issue `#15` — Auditoria WCAG 2.2 AA, Privacidade LGPD/GDPR, Lighthouse CI & Otimizações CWV

- [`tests/e2e/privacy-and-wcag-audit.spec.ts`](../../tests/e2e/privacy-and-wcag-audit.spec.ts): suíte dedicada cobrindo 8 rotas principais (`/`, `/estudo/o-capital-a-mercadoria/`, `/analises/`, `/glossario/`, `/linha-do-tempo/`, `/mapa-do-conhecimento/`, `/trilhas/`, `/privacidade/`):
  - **LGPD/GDPR:** `0` cookies, `0` requisições externas (zero Google Fonts, analytics ou YouTube automático) e `0` `<iframe>` antes da interação do leitor.
  - **WCAG 2.2 AA (`@axe-core/playwright`):** validação explícita `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` nos 3 temas (`Papel`, `Arquivo Escuro`, `Sépia`) com `0` violações críticas ou sérias.
  - **Teclado & Reflow (Zoom 200%):** skip link (`Pular para o conteúdo`), acordeão por setas, busca (`Ctrl+K` / `Escape`), bottom sheet mobile (`375px`) e ausência de scroll horizontal em `640×720` e `375×812`.
  - **Core Web Vitals:** `LCP < 2000ms` e `CLS < 0.05`.
- [`lighthouserc.json`](../../lighthouserc.json) + [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml): integração do **Lighthouse CI** (`@lhci/cli`) no pipeline de CI com relatórios locais (`.lighthouseci/` ignorado no `.gitignore`) e metas `Performance >= 95`, `Accessibility >= 98`, `LCP <= 2000ms` e `CLS <= 0.05`.
- **Otimizações de performance e estabilidade:**
  - [`src/layouts/BaseLayout.astro`](../../src/layouts/BaseLayout.astro): `<link rel="preload" as="font" crossorigin>` para `source-serif-4-latin-normal-400-700.woff2`, `fraunces-latin-normal-400-700.woff2` e `ibm-plex-sans-latin-normal-400.woff2`, zerando o CLS de troca de fonte no cabeçalho de `/glossario/` (`0.0806` → `0.0009`).
  - [`scripts/serve-dist.mjs`](../../scripts/serve-dist.mjs): compressão `gzip` nativa para preview/CI realista.
  - [`src/layouts/ReadingLayout.astro`](../../src/layouts/ReadingLayout.astro): `<AudioReaderPlayer client:load />` para registro imediato dos eventos de leitura em voz alta.

### Issue `#16` — SEO Acadêmico Técnico, Open Graph & Estrutura i18n

- [`astro.config.mjs`](../../astro.config.mjs), [`src/i18n/locales.ts`](../../src/i18n/locales.ts) e [`src/i18n/ui.ts`](../../src/i18n/ui.ts): estrutura **Astro i18n** com `pt-br` padrão (`prefixDefaultLocale: false`) e fallback preparado para `/es/` e `/en/`, geração de URLs canônicas, links `hreflang` (`pt-BR` e `x-default`) e `@astrojs/sitemap` excluindo `/manutencao/` e `/offline/`.
- [`src/pages/robots.txt.ts`](../../src/pages/robots.txt.ts): geração estática de `/robots.txt` apontando para `https://estudemarxismo.com.br/sitemap-index.xml` e bloqueando `/manutencao/` e `/offline/`.
- [`src/lib/seo.ts`](../../src/lib/seo.ts): helpers tipados de JSON-LD (`Schema.org`) integrados em:
  - [`src/pages/index.astro`](../../src/pages/index.astro) (`WebSite` + `EducationalOrganization`)
  - [`src/pages/estudo/[...slug].astro`](../../src/pages/estudo/%5B...slug%5D.astro) (`Book` + `BreadcrumbList`)
  - [`src/pages/analises/[...slug].astro`](../../src/pages/analises/%5B...slug%5D.astro) (`ScholarlyArticle` + `BreadcrumbList`)
  - [`src/pages/trilhas/[slug]/index.astro`](../../src/pages/trilhas/%5Bslug%5D/index.astro) (`Course` + `BreadcrumbList`)
  - [`src/pages/estudantes/faq/index.astro`](../../src/pages/estudantes/faq/index.astro) (`FAQPage` + `BreadcrumbList`)
- [`scripts/generate-og.mjs`](../../scripts/generate-og.mjs) & [`public/og/atlas-dialetico.png`](../../public/og/atlas-dialetico.png): template Open Graph (`1200×630`) no estilo **Atlas Dialético**, ligado em [`BaseLayout.astro`](../../src/layouts/BaseLayout.astro) (`og:*` e `twitter:card="summary_large_image"`).
- Testes dedicados em [`tests/unit/seo-and-i18n.test.ts`](../../tests/unit/seo-and-i18n.test.ts) e [`tests/e2e/seo-and-i18n.spec.ts`](../../tests/e2e/seo-and-i18n.spec.ts).

### Issue `#17` — Lançamento Soft Beta em `https://estudemarxismo.com.br` & Sustentabilidade

- [`.github/workflows/deploy.yml`](../../.github/workflows/deploy.yml): deploy automático para **Cloudflare Workers Static Assets** via `npx --yes wrangler@4 deploy`, condicionado a `workflow_run` após conclusão `success` de `CI — Qualidade, Segurança e Testes` na `main` (e `workflow_dispatch`), validado com sucesso na run `#49381911210` (`https://estudemarxismo.pspontes.workers.dev` + Custom Domain `https://estudemarxismo.com.br`).
- **Cloudflare Web Analytics & CSP:** ativado monitoramento agregado sem cookies (Zone Analytics na borda + Web Analytics automático na Cloudflare), com suporte opcional a `PUBLIC_CF_WEB_ANALYTICS_TOKEN` em [`BaseLayout.astro`](../../src/layouts/BaseLayout.astro) e liberação de `https://static.cloudflareinsights.com` / `https://cloudflareinsights.com` em [`public/_headers`](../../public/_headers).
- [`src/pages/apoie/index.astro`](../../src/pages/apoie/index.astro): seção transparente de sustentabilidade com **Associação Solidária (OpenCollective com livro aberto)** e **Apoio Pontual via Pix direto sem intermediários**, preservando 100% do acesso gratuito.
- [`docs/CHECKLIST_LANCAMENTO_BETA.md`](../CHECKLIST_LANCAMENTO_BETA.md): guia operacional completo de lançamento, SSL Full (strict), Web Analytics, Google Search Console, Bing Webmaster Tools e roteiro para sessão com leitores piloto.

### Estado Final da Suíte de Qualidade (MVP v1 em Produção)

- **`npm run lint`:** 0 erros, 0 avisos
- **`npx astro check`:** 0 erros, 0 avisos, 0 hints (`148` arquivos)
- **`npm test` (`Vitest`):** **23/23 arquivos · 119/119 testes passando**
- **`npm run build`:** **50 páginas estáticas + `robots.txt` + `sitemap-index.xml` + `/rss.xml` + índice Pagefind**
- **`npx playwright test --workers=6`:** **107/107 testes E2E passando** (3 temas, 4 viewports, WCAG 2.2 AA, LGPD/GDPR, SEO/JSON-LD)
- **Lighthouse CI (Desktop):** Performance **97–99**, Accessibility **100**, LCP **890–1222ms**, CLS **0.0009–0.0024**
- **Produção:** `https://estudemarxismo.com.br` online com HTTPS, Cloudflare Workers CDN, Web Analytics sem cookies, Google Search Console e Bing Webmaster configurados.

---

## 2. Lições Aprendidas na Fase 4

1. **CLS em cabeçalhos com `font-display: swap`:**
   - Mesmo com `Source Serif 4` e `Fraunces` preloadadas, a ausência de preload da fonte de UI (`ibm-plex-sans-latin-normal-400.woff2`) causou deslocamento horizontal (`CLS = 0.0806`) no bloco de controles do cabeçalho em `/glossario/`. Preloadar também `ibm-plex-sans` 400 reduziu o CLS para `0.0009`.
2. **Hidratação de islands disparadas por eventos customizados:**
   - Islands invisíveis acionadas por botões estáticos do layout (como `<AudioReaderPlayer />`) não devem usar `client:idle`, pois cliques rápidos logo após `networkidle` podem ocorrer antes de `requestIdleCallback`; `client:load` elimina a condição de corrida.
3. **Deploy seguro pós-CI no GitHub Actions:**
   - Usar `workflow_run` vinculado ao workflow de CI (`conclusion == 'success'`) e checkout explícito em `github.event.workflow_run.head_sha` evita que commits com falha nos testes E2E/Lighthouse sejam publicados em paralelo. Além disso, executar `npx --yes wrangler@4 deploy` diretamente evita dependência de SHAs externos de wrappers de terceiros.

---

## 3. Backlog Futuro (Pós-Beta / v2)

Todas as fases do MVP (`Fases 0 a 4`, Milestones `#1` a `#5`) estão **concluídas**. O backlog aberto para próximas iterações inclui:

- `#28` — Atalho `destacar_na_timeline` para interligar textos/verbetes diretamente ao marco na Linha do Tempo.
- `#29` — Documentação técnica completa da arquitetura e do código-fonte.
- Futuros ajustes coletados nas sessões com leitores piloto, ampliação do acervo editorial e traduções `/es/` e `/en/` usando a estrutura i18n já configurada.
