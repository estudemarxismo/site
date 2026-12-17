# Arquitetura de Imagens — Site (`estudemarxismo.com.br`)

> **Fonte única da verdade do consumo de imagens no site.** Como as variantes
> `avif`/`webp` são geradas no CMS, como o site as consome em `<picture>` e por que
> dimensões explícitas são obrigatórias (anti-CLS).
>
> **Issue:** [`estudemarxismo/site#47`](https://github.com/estudemarxismo/site/issues/47) (Fase 6) — parte *site* (consumo + budgets).
> **Issues correlatas:** `#44` (upload entrega `width`/`height`), `#40` (budgets CWV no `lighthouserc.json`), ADR-0005 (evolução do pipeline de mídia, no CMS).

---

## 1. Divisão de responsabilidade (CMS ↔ site)

| Etapa | Onde acontece | O quê |
| :-- | :-- | :-- |
| **Upload** | CMS (`#44`) | Guarda o arquivo original + `altText` + **`width`/`height`** (metadados da mídia). |
| **Publish** | CMS (ADR-0005) | Gera as variantes **`sharp → avif`/`webp`** a partir do original e as escreve **no repositório do site** ao lado do original (mesmo basename, extensão trocada), junto com as dimensões no frontmatter/MDX. |
| **Consumo** | **Site (este documento)** | Lê os arquivos no **build** e emite `<picture>` com as variantes disponíveis; degrada para `<img>` quando não há variantes. |
| **Deploy** | Cloudflare Workers | Serve os arquivos estáticos de `dist/` (ver [`DEPLOY.md`](./DEPLOY.md)). |

> A geração de variantes **não** roda no site: o site é estático e **não** adiciona
> dependências (`sharp`/`astro:assets`). Ele apenas **consome** o que o CMS publicou —
> **zero requisição extra** em runtime.

## 2. Contrato de nomes

As variantes usam o **mesmo basename** do original, com a extensão trocada:

```text
/media/figura.jpg   (original — fallback obrigatório)
/media/figura.avif  (variante AVIF, preferida)
/media/figura.webp  (variante WebP, segunda preferência)
```

- Extensões raster elegíveis a variantes: **`jpg` · `jpeg` · `png`**.
- **`svg`** e **`gif`** (animado) **não** ganham variantes — são servidos como estão.
- URLs **remotas** (`https://…`, `//…`) ou **inline** (`data:`/`blob:`) nunca têm
  variantes locais: o componente degrada para `<img>` sem tocar o filesystem.

## 3. Componente de consumo — `ContentImage.astro`

Implementado em [`src/components/mdx/ContentImage.astro`](../src/components/mdx/ContentImage.astro),
com a lógica pura (client-safe) em [`src/lib/responsive-image.ts`](../src/lib/responsive-image.ts).

- **Detecção em build time:** o componente checa `fs.existsSync` em `public/` para
  cada variante-candidata — nenhuma requisição é feita em runtime.
- **Ordem do `<picture>`:** `avif` → `webp` → `<img>` (original). O `<img>` é sempre
  emitido (fallback universal).
- **Defaults de acessibilidade/performance:** `loading="lazy"` + `decoding="async"`.
  Imagens de **hero/LCP** usam `priority` → `loading="eager"` + `fetchpriority="high"`.
- **Degradação:** sem variantes em disco → apenas `<img>` (comportamento idêntico ao
  conteúdo atual, que **não** tem imagens).

### HTML gerado

Sem variantes (fallback):

```html
<img src="/media/figura.jpg" alt="Figura" width="1200" height="630" loading="lazy" decoding="async">
```

Com variantes `avif` + `webp`:

```html
<picture>
  <source srcset="/media/figura.avif" type="image/avif">
  <source srcset="/media/figura.webp" type="image/webp">
  <img src="/media/figura.jpg" alt="Figura" width="1200" height="630" loading="lazy" decoding="async">
</picture>
```

Hero/LCP (`priority`):

```html
<img src="/media/hero.jpg" alt="Hero" width="1600" height="900" loading="eager" decoding="async" fetchpriority="high">
```

### Onde é aplicado

O componente é injetado como **override do `img` do MDX** nos pontos em que conteúdo
é renderizado (markdown → `<img>`):

- [`src/pages/estudo/[...slug].astro`](../src/pages/estudo/%5B...slug%5D.astro)
- [`src/pages/analises/[...slug].astro`](../src/pages/analises/%5B...slug%5D.astro)
- [`src/pages/glossario/index.astro`](../src/pages/glossario/index.astro)

```astro
<Content components={{ h2: HeadingH2, h3: HeadingH3, img: ContentImage }} />
```

> Hoje o acervo é **textual** (sem imagens de conteúdo), então o override não altera
> nenhuma página — ele **prepara** o site para receber as imagens otimizadas do CMS
> sem novo trabalho de front-end.

## 4. Dimensões obrigatórias (anti-CLS)

`width`/`height` **explícitos** são obrigatórios em toda imagem de conteúdo: reservam
o espaço antes do carregamento e evitam *layout shift* (CLS). O CMS os entrega no
upload (`#44`) e no publish; o componente apenas os repassa ao `<img>`.

> Valores não numéricos (ex.: `width="50%"`) são repassados como vieram; a reserva de
> espaço fica por conta do CSS.

## 5. Budgets de Core Web Vitals

Os budgets de **LCP / CLS / TBT / acessibilidade** são definidos e mantidos **em um
único lugar** — [`lighthouserc.json`](../lighthouserc.json) — e documentados em
[`DEPLOY.md` §6](./DEPLOY.md#6-performance-no-ci--lighthouse-mobile-throttled)
(issue **`#40`**, ratificado pelo PO). **Este documento não os duplica**: apenas
registra a referência cruzada **site `#47` ↔ `#40`**.

- **INP:** o Lighthouse **12.6.1** (via `@lhci/cli@0.15.x`) **ainda não expõe o INP
  como métrica assertável** de forma estável (só o *insight* experimental
  `interaction-to-next-paint-insight`). Por isso o gate continua usando **TBT** como
  proxy de bloqueio de *main-thread* e o INP permanece **lab-only** (alvo de produto
  `< 100 ms`, [`PRD_PRODUTO.md`](./PRD_PRODUTO.md) §4). Nenhum assert novo de INP foi
  adicionado — o `lighthouserc.json` não foi alterado por esta frente.

## 6. Testes

- [`tests/unit/responsive-image.test.ts`](../tests/unit/responsive-image.test.ts) —
  lógica pura: troca de extensão, formatos não-raster, URLs remotas/inline,
  resolução de fontes (sem variantes / só webp / avif+webp).
- [`tests/unit/content-image.test.ts`](../tests/unit/content-image.test.ts) —
  componente via **Container API** do Astro: degradação para `<img>`, `<picture>`
  na ordem correta, dimensões presentes, `priority` e **autodetecção real** de
  arquivos em `public/`.

```bash
npm test                              # suíte completa (inclui os dois acima)
```
