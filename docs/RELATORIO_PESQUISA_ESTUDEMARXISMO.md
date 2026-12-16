# Relatório de Pesquisa: Website Educacional Marxismo (estudemarxismo.com.br)

**Data:** Dezembro 2026 (Revisão 2.2 — Política LTS & Workers Static Assets)  
**Fase:** Pesquisa e definição de arquitetura  
**Domínio:** estudemarxismo.com.br (Cloudflare DNS)  
**Hospedagem:** Cloudflare Workers (Static Assets + Workers Builds — custo zero)  
**Público:** Estudantes, militantes, curiosos  

---

## 1. Análise de Sites de Referência

### 1.1 Marxists Internet Archive (marxists.org)
**Referência primária** — maior acervo multilíngue de textos marxistas (80+ idiomas, 400k+ documentos, 1.1 TB).

| Aspecto | Detalhes |
|---------|----------|
| **Estrutura organizacional** | Por autor, assunto, evento histórico + "Encyclopedia of Marxism" (glossário) |
| **Navegação** | Índices por autor, assunto, arquivo histórico, enciclopédia, seção de estudantes |
| **Tecnologia** | HTML estático + CSS, templates básicos por seção, servidores Apache em Linux/Unix |
| **Multilinguagem** | 83 idiomas (abr/2026), cada seção replica estrutura base mas varia em escopo |
| **Governança** | Comitê diretor voluntário (76 voluntários ativos em 2025), espelhos em 3 continentes |
| **Sustentabilidade** | Doações voluntárias, sem fins lucrativos, infraestrutura distribuída |

**Lições para estudemarxismo.com.br:**
- Estrutura por **autor / tema / período histórico** funciona para conteúdo denso
- **Seção "Para Estudantes"** (Student's Section) essencial para onboarding
- Template base consistente + autonomia por seção = escalabilidade voluntária
- Espelhamento geográfico (mirrors) garante resiliência

### 1.2 Zinn Education Project (zinnedproject.org)
**Referência pedagógica** — recursos didáticos gratuitos organizados por tema, período, nível de leitura.

| Aspecto | Detalhes |
|---------|----------|
| **Organização** | Temas (29), períodos (16), nível de leitura (5), tipo de material |
| **Conteúdo** | 100+ atividades didáticas (PDF), 300+ anotações de recursos, timeline interativa |
| **Acesso** | Registro gratuito para download, foco em professores ensino médio/fundamental |
| **Sustentabilidade** | Coordenação Rethinking Schools + Teaching for Change (ONGs), doações, grants |
| **Diferencial** | Foco **pedagógico** (como ensinar), não apenas repositório de textos |

**Lições:**
- **Taxonomia múltipla** (tema + período + nível + formato) = descoberta flexível
- Materiais **prontos para uso em sala** (PDFs, planos de aula) aumentam adoção
- Parceria entre ONGs educacionais = credibilidade + captação de recursos

### 1.3 Jacobin (jacobin.com)
**Referência editorial moderna** — revista socialista com 3M+ visitas/mês, design distinto.

| Aspecto | Detalhes |
|---------|----------|
| **Modelo** | Conteúdo web gratuito (loss leader) → assinatura impressa trimestral (75k assinantes) |
| **Design** | Tipografia custom (Lateral + Rosart), identidade visual forte (guilhotina), ilustrações comissionadas |
| **Conteúdo** | 500+ artigos/ano online (curtos, atuais) + edições temáticas impressas |
| **Tecnologia** | Site moderno, performance otimizada, CDN |
| **Sustentabilidade** | Assinaturas (preços escalonados por renda), doações, foundation 501(c)(3), grants |

**Lições:**
- **Design diferenciado** quebra estereótipo "esquerda = feio/antigo"
- **Conteúdo web como funil** para produto pago (impresso/cursos)
- **Preço escalonado** ("se a vida te tratou bem, pague mais") alinhado a valores
- Podcasts/rádio como extensão de marca

---

## 2. Arquitetura de Informação para Conteúdo Denso

### 2.1 Princípios Fundamentais (Fontes: Yale UX, Web Style Guide, W3C)

| Princípio | Aplicação no Projeto |
|-----------|---------------------|
| **Hierarquia rasa** (máx. 3 níveis) | Home → [Textos, Cursos, Glossário, Linha do Tempo, Análises] → Subcategorias |
| **Navegação consistente** | 5-6 itens no menu principal, labels em linguagem do usuário |
| **Múltiplas portas de entrada** | 50%+ tráfego entra por páginas internas (SEO, links diretos) |
| **Classificação múltipla** | Mesmo conteúdo acessível por autor, tema, período, tipo, nível |
| **Progressive disclosure** | Resumo → Texto completo → Materiais complementares |
| **Chunking** | Textos longos divididos em capítulos/páginas com TOC navegável |

### 2.2 Estrutura Proposta (Sitemap)

```
estudemarxismo.com.br/
├── /                          # Home: hero, destaques, busca, navegação principal
├── /textos/                   # Biblioteca de textos clássicos
│   ├── /autores/              # Índice por autor (Marx, Engels, Lenin, Rosa, Gramsci...)
│   ├── /temas/                # Filosofia, Economia, História, Política, Arte...
│   ├── /periodos/             # Século XIX, Revolução Russa, Pós-Guerra, Contemporâneo
│   └── /colecoes/             # Obras completas, Seleções temáticas, Antologias
├── /trilhas/                  # Trilhas de estudo por perfil e disponibilidade (alias /cursos/)
│   ├── /iniciante/            # Total iniciantes ("Primeiros Passos no Marxismo")
│   ├── /pouco-tempo/          # Sessões curtas ("Estudo em Pílulas — 15 min/dia")
│   ├── /intermediario/        # Capital Vol.1, Estado e Revolução, etc.
│   ├── /avancado/             # Teoria crítica, Marxismos latino-americanos
│   └── /metodologia/          # Como ler Marx, Ferramentas de pesquisa
├── /mapa-do-conhecimento/     # Visão de Grafo Global interativa (estilo Obsidian) + lista acessível
├── /glossario/                # Enciclopédia de termos (inspirada MIA)
│   ├── /conceitos/            # Mais-valia, dialética, materialismo histórico...
│   ├── /biografias/           # Autoras/es, militantes, pensadores
│   └── /eventos/              # Comuna de Paris, Outubro 17, 1968...
├── /linha-do-tempo/           # Timeline interativa (século XIX → hoje)
│   ├── /marcos-teoricos/      # Publicações-chave
│   ├── /marcos-historicos/    # Revoluções, congressos, debates
│   └── /pensadores/           # Linha de vida dos principais autores
├── /analises/                 # Análises contemporâneas
│   ├── /artigos/              # Ensaios, resenhas, debates atuais
│   ├── /dossies/              # Temas quentes: clima, IA, trabalho, fascismo
│   └── /entrevistas/          # Com pesquisadores, militantes, autoras/es
├── /estudantes/               # Onboarding (inspirado MIA Student Section)
│   ├── /por-onde-comecar/     # Trilha guiada para iniciantes
│   ├── /faq/                  # Conceitos errados, dúvidas comuns
│   ├── /metodo-estudo/        # Grupos de leitura, fichamento, anotações
│   └── /recursos-extras/      # Mapas conceituais, audiobooks, vídeos
├── /sobre/                    # Missão, equipe, transparência, doações
├── /apoie/                    # Modelo de sustentabilidade
└── /busca/                    # Busca full-text com filtros (autor, tema, período, tipo)
```

### 2.3 Taxonomia e Metadados (por conteúdo)

```yaml
# Frontmatter padrão para todos os conteúdos (exemplo ilustrativo)
titulo: "O Capital, Livro I"
autor: "Karl Marx"
ano_original: 1867
idioma_original: "de"
tradutores: ["Reginaldo Sant'Anna", "Rubens Enderle"]
categoria_principal: "economia-politica"
temas: ["economia-politica", "teoria-do-valor", "critica-da-economia-politica"]
periodo: "primeira-internacional"
tipo: "livro"  # livro | capitulo | artigo | manifesto | carta | curso | glossario
nivel_leitura: "avancado"  # iniciante | intermediario | avancado
palavras_chave: ["mais-valia", "trabalho-abstrato", "fetichismo-da-mercadoria"]
pre_requisitos: ["salario-preco-e-lucro", "trabalho-assalariado-e-capital"]
proximo_topico: ["o-capital-cap-2-troca", "fetichismo-da-mercadoria"]
conceitos_chave: ["mercadoria", "trabalho-abstrato", "mais-valia"]
relacionados: ["manuscritos-economico-filosoficos", "contribuicao-critica-economia-politica"]
tempo_leitura_min: 25
sumario: "Resumo de 2-3 frases para SEO e preview"
toc: true
capitulos: 33
status: "publicado"  # rascunho | revisao | publicado | arquivado
licenca: "CC BY-SA 4.0"  # "Dominio Publico" | "CC BY-SA 4.0"
fonte_nome: "Marxists Internet Archive (MIA)"
fonte_url: "https://www.marxists.org/portugues/marx/1867/ocapital-v1/index.htm"
transcritores_mia: ["Voluntários MIA"]
revisao_direitos_autorais: true
```

---

## 3. Stack Tecnológica Recomendada

### 3.1 Comparativo de Frameworks (2026)

| Critério | **Astro** ⭐ RECOMENDADO | Hugo | Next.js (static export) |
|----------|------------------------|------|------------------------|
| **Build speed** | Rápido | ⚡⚡⚡ Mais rápido | Moderado |
| **Zero JS by default** | ✅ Islands architecture | ✅ | ❌ React runtime |
| **Content Collections (schema)** | ✅ Type-safe, validação | Frontmatter apenas | Manual |
| **MDX / Componentes em Markdown** | ✅ Nativo | Shortcodes (limitado) | ✅ Nativo |
| **i18n nativo** | ✅ v3.5+ (routing, fallback) | ✅ Melhor do mercado | ✅ next.config.js |
| **Taxonomias nativas** | Via collections | ✅ Built-in (tags, categories, custom) | Manual |
| **Image optimization** | ✅ Built-in | ✅ Hugo Pipes | ✅ next/image |
| **Search integration** | Pagefind (nativo/estático) / Algolia | Pagefind/Lunr | Algolia/Pagefind |
| **Learning curve** | Baixa-Média | Média (Go templates) | Média (React) |
| **Ecosystem/CMS** | 20+ headless CMS + React Islands | Básico | Muitos |
| **Deploy Cloudflare Workers Static Assets** | ✅ Nativo (output estático, preview por branch) | ✅ Static apenas | ✅ Static export |
| **Multilang PT-BR/ES/EN** | ✅ Excelente | ✅ Excelente | ✅ Bom |

### 3.2 Decisão: **Astro 7.4.x + Tailwind CSS 4.3.x + React 19.3 Islands (`@astrojs/react`) + Motion 14 (`motion/react`) + TypeScript 6.0**

> **Nota sobre Starlight:** Avaliado inicialmente, mas **descartado** para o site principal por engessar o design autoral **Atlas Dialético**. Toda a estrutura editorial usa layouts customizados (`AtlasLayout` / `ReadingLayout`) com Content Collections (`astro/zod`) e View Transitions nativas.
> **Nota sobre versões estáveis/LTS:** Segue rigorosamente [`docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md) (Node 26 LTS, Astro 7.4.14, TS 6.0.3 por compatibilidade com tooling, Motion 14.14.x pelo cooldown de 90 dias).

**Justificativa:**
1. **Content Collections** = schema validation (`astro/zod`) para metadados consistentes em milhares de textos
2. **Islands architecture (`@astrojs/react`)** = texto longo em HTML puro (zero JS no corpo) + React + Motion hidratados seletivamente apenas nas ilhas interativas (acordeão espacial, grafo conceitual, busca, timeline, glossário/footnotes popover, modo foco, anotações offline, lightbox de vídeos e diagramas ISOTYPE animados)
3. **Astro View Transitions (`<ClientRouter />`)** = transições espaciais contínuas entre pranchas e folhas de leitura
4. **i18n routing nativo** = `/pt-br/`, `/es/`, `/en/` com fallback automático
5. **MDX** = componentes didáticos dentro de Markdown (ex: `<IsotypeDiagram />`, `<VideoCard />`, `<GlossaryPopover term="mais-valia" />`)
6. **Performance** = Core Web Vitals excelentes e bateria preservada em sessões de 1–2h
7. **Deploy** = push no GitHub → build automático e preview por branch no **Cloudflare Workers (Static Assets)** (custo zero, conforme recomendação oficial da Cloudflare para novos projetos; Pages é mantido apenas para projetos existentes)

### 3.3 Arquitetura de Deploy (**Cloudflare Workers Static Assets** — Zero Manutenção de Servidor)

```
┌─────────────────┐     ┌────────────────────────┐     ┌──────────────────────────────────┐
│   GitHub Repo   │────▶│     Workers Builds     │────▶│ Cloudflare Workers Static Assets │
│  (MDX + Astro)  │     │  • npm ci + npm audit  │     │  • Edge CDN + DNS + SSL Strict   │
│  • CI (lint/a11y│     │  • astro build +       │     │  • Cache Rules + _headers        │
│    /astro check)│     │    pagefind (./dist)   │     │  • Brotli + Early Hints + WAF    │
└─────────────────┘     └────────────────────────┘     └──────────────────────────────────┘
```

**Configuração `wrangler.jsonc` (output 100% estático, sem Worker script nem adapter `@astrojs/cloudflare`):**
```jsonc
{
  "name": "estudemarxismo",
  "compatibility_date": "2026-12-01",
  "assets": {
    "directory": "./dist"
  }
}
```

**Headers estáticos (`public/_headers`, suportado nativamente junto com `_redirects` no Workers Static Assets):**
```text
/*
  X-Frame-Options: SAMEORIGIN
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/_astro/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable
```

**Cloudflare Settings (compatíveis com Free Plan):**
- **SSL/TLS:** Full (Strict)
- **Brotli:** On
- **Early Hints:** On
- **Cache Rules** *(substitui legacy Page Rules)*: cache otimizado para páginas estáticas e assets imutáveis
- **Imagens:** otimizadas em build-time via **`Astro Assets`** (WebP/AVIF) — **não** depender de Cloudflare Polish (recurso exclusivo de planos pagos Pro+) nem de Auto Minify (descontinuado pela Cloudflare).
- **CLI Cloudflare:** usar **Wrangler 4.x** estável quando necessário (o CLI `cf` está em beta e é proibido pela política de versões).
- **Nota sobre VPS (Opcional futuro):** Oracle Cloud Always Free (ARM) só será necessária no futuro caso o projeto decida hospedar serviços próprios com banco de dados (ex.: Umami/Plausible self-hosted ou sincronização opcional de anotações); para o site editorial e Cloudflare Web Analytics, **Cloudflare Workers (Static Assets)** resolve tudo com custo zero e manutenção mínima.

### 3.4 CMS / Gestão de Conteúdo

| Opção | Verdito |
|-------|---------|
| **Markdown + Git (GitHub/GitLab)** ✅ **RECOMENDADO** | Zero custo, versionamento nativo, PR workflow, colaboração distribuída, sem vendor lock-in |
| **Headless CMS (CloudCannon, Decap CMS, TinaCMS)** | Boa para editores não-técnicos, mas adiciona dependência |
| **Notion + sync** | Frágil, API limits, não recomendado para fonte primária |
| **Admin panel custom (Astro DB / Payload / Keystatic)** | Overkill para fase inicial |

**Workflow editorial proposto:**
1. Conteúdo em `src/content/` (collections: textos, cursos, glossario, analises)
2. Editores criam branch → editam `.md`/`.mdx` → abrem PR
3. CI valida schema (Zod), links, imagens, build
4. Merge → deploy automático e atômico via **Workers Builds** para **Cloudflare Workers (Static Assets)** (com preview URL por branch)
5. Cache edge atualizado automaticamente a cada deploy no Cloudflare Workers

---

## 4. Estratégia SEO para Nicho Acadêmico/Educacional

### 4.1 Pilares (Fontes: Ahrefs, Semrush, Search Engine Journal, EAB 2026)

| Pilar | Ações Concretas |
|-------|-----------------|
| **E-E-A-T** | Autoras/es identificados (bio + credenciais), revisão por pares, datas de atualização, citações de fontes primárias |
| **Topic Clusters** | Página-pilar por tema (ex: "Mais-valia") → cluster: definição, origem no Capital, debates atuais, FAQ, materiais de estudo |
| **Answer-First Content** | Resumo executivo (2-3 frases) no topo de cada página, depois aprofundamento |
| **Long-tail Keywords** | "o que é mais-valia explicação simples", "como ler o capital volume 1 guia estudo", "marxismo no brasil história" |
| **Structured Data** | `ScholarlyArticle`, `Book`, `Course`, `FAQPage`, `BreadcrumbList`, `ItemList` (para syllabi) |
| **Core Web Vitals** | LCP < 2.5s, INP < 200ms, CLS < 0.1 (Astro + Cloudflare entrega nativamente) |
| **AI/GEO Optimization** | Conteúdo abrangente que IA não resume bem, dados originais, perspectivas únicas |

### 4.2 Keyword Strategy (Exemplos PT-BR)

| Intenção | Keywords Alvo | Tipo de Página |
|----------|---------------|----------------|
| **Informacional ampla** | "o que é marxismo", "marxismo para iniciantes" | `/estudantes/por-onde-comecar` |
| **Conceitual** | "mais-valia definição", "materialismo histórico explicação" | `/glossario/conceitos/mais-valia` |
| **Estudo guiado** | "como ler o capital guia", "trilha estudo marxismo" | `/cursos/iniciante/capital-vol1` |
| **Histórica** | "história do marxismo no brasil", "comunismo america latina" | `/analises/dossies/marxismo-brasil` |
| **Contemporânea** | "marxismo mudança climática", "trabalho plataforma uber marxismo" | `/analises/artigos/` |
| **Acadêmica** | "gramsci hegemonia cultura", "lukacs reificação" | `/textos/autores/gramsci/hegemonia` |

### 4.3 Technical SEO Checklist

- [ ] `sitemap.xml` automático (Astro `@astrojs/sitemap`)
- [ ] `robots.txt` permitindo tudo, apontando sitemap
- [ ] `hreflang` tags para PT-BR / ES / EN (Astro i18n nativo)
- [ ] Canonical URLs consistentes
- [ ] Open Graph + Twitter Cards em todos os conteúdos
- [ ] JSON-LD structured data por tipo de conteúdo
- [ ] Search Console + Bing Webmaster Tools configurados
- [ ] IndexNow / Bing URL Submission API no CI
- [ ] Monitoramento: Ahrefs/Semrush (grátis para site próprio) + Search Console

---

## 5. Acessibilidade (WCAG 2.2 AA)

### 5.1 Requisitos Obrigatórios (Fontes: W3C, WAI, DfE UK)

| Critério WCAG | Implementação no Astro |
|---------------|------------------------|
| **1.1.1 Non-text Content (A)** | `alt` descritivo em todas as imagens; SVGs decorativos com `aria-hidden="true"` |
| **1.3.1 Info & Relationships (A)** | HTML semântico: `<header>`, `<main>`, `<nav>`, `<article>`, `<aside>`, `<section>`, headings hierárquicos (h1→h2→h3) |
| **1.4.3 Contrast (AA)** | Ratio 4.5:1 (texto normal), 3:1 (large text); design system com tokens de cor validados |
| **1.4.4 Resize Text (AA)** | Unidades relativas (`rem`, `em`), sem `px` fixo; zoom 200% sem perda de função |
| **2.1.1 Keyboard (A)** | Todos os interativos focáveis (`<button>`, `<a>`, `<input>`), focus visible (`:focus-visible`), skip link |
| **2.4.1 Bypass Blocks (A)** | Skip to main content link, landmarks ARIA (`role="main"`, `role="navigation"`) |
| **2.4.6 Headings and Labels (AA)** | Headings descritivos, labels em formulários (`<label for="...">`) |
| **3.1.1 Language of Page (A)** | `<html lang="pt-BR">` + `lang` em trechos ES/EN |
| **3.1.2 Language of Parts (AA)** | `lang="es"` / `lang="en"` em citações e trechos estrangeiros |
| **3.2.3 Consistent Navigation (AA)** | Menu, busca, trocador de idioma sempre na mesma posição/ordem |
| **3.3.2 Labels or Instructions (A)** | Busca com label, filtros com legendas, formulários acessíveis |

### 5.2 Específicos para Conteúdo Denso/Acadêmico

| Desafio | Solução |
|---------|---------|
| **Textos longos (SC 3.1.5 Reading Level AAA)** | Resumo em linguagem simples no topo; glossário tooltip em termos técnicos; versão áudio (futuro) |
| **Navegação em documentos longos** | TOC fixo (sticky) lateral, anchor links, "voltar ao topo", progress indicator |
| **Citações e notas de rodapé** | `<aside class="footnotes">` com links bidirecionais (`id`/`href`), `role="doc-footnote"` |
| **Múltiplos idiomas** | `lang` attribute correto, direção RTL se necessário (árabe/farsi no futuro) |
| **Tabelas de dados (marx: tabelas do Capital)** | `<table>` semântico com `<caption>`, `<thead>`, `<th scope="col/row">` |

### 5.3 Ferramentas de Validação Contínua

- **axe-core** no CI (GitHub Actions)
- **Lighthouse CI** (performance + a11y)
- **Pa11y** para regressão visual
- Testes manuais: NVDA (Windows), VoiceOver (Mac), navegação só teclado

---

## 6. Abordagem Multilíngue (PT-BR + ES + EN)

### 6.1 Estratégia: **Subdiretórios com Astro i18n Routing**

```
src/
├── content/
│   ├── textos/
│   │   ├── pt-br/          # Conteúdo original PT-BR
│   │   ├── es/             # Traduções ES
│   │   └── en/             # Traduções EN
│   ├── cursos/
│   ├── glossario/
│   └── analises/
├── pages/
│   ├── [locale]/           # Routing dinâmico por locale
│   │   ├── index.astro
│   │   ├── textos/
│   │   ├── cursos/
│   │   └── ...
│   └── rss.xml.js          # Feed por locale
└── i18n/
    ├── ui-pt-br.json       # Strings da interface
    ├── ui-es.json
    └── ui-en.json
```

### 6.2 Configuração Astro (`astro.config.mjs`)

```javascript
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://estudemarxismo.com.br',
  i18n: {
    defaultLocale: 'pt-br',
    locales: ['pt-br', 'es', 'en'],
    routing: {
      prefixDefaultLocale: false, // / para PT-BR (MVP); /es/ e /en/ com fallback
    },
    fallback: {
      es: 'pt-br',
      en: 'pt-br',
    },
  },
  integrations: [react(), mdx(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
```

### 6.3 Workflow de Tradução

| Fase | Abordagem |
|------|-----------|
| **MVP (Fase 1)** | Apenas PT-BR; estrutura pronta para ES/EN |
| **Fase 2** | Tradução prioritária: navegação, home, glossário, cursos iniciante |
| **Fase 3** | Tradução de textos clássicos (domínio público) via colaboração voluntária |
| **Fase 4** | Conteúdo original em ES/EN (análises contemporâneas, dossiês) |

**Ferramentas de apoio:**
- **Crowdin / Weblate / POEditor** (grátis para open source) para gestão de traduções
- **GitHub Discussions / Issues** para coordenação de voluntários tradutores
- **CI check:** `astro check` valida links cruzados entre idiomas (`hreflang`)

---

## 7. Modelo de Sustentabilidade

### 7.1 Princípios (Fontes: UNESCO, MIT OCW, Downes, OER Sustainability Models)

| Princípio | Aplicação |
|-----------|-----------|
| **Gratuidade radical** | Todo conteúdo educacional sempre gratuito, sem paywall |
| **Sem publicidade** | Não vendemos atenção; independência editorial |
| **Transparência total** | Orçamento público, relatórios anuais, decisões documentadas |
| **Governança comunitária** | Assembleia de contribuidores, conselho consultivo |
| **Diversificação de receita** | Não depender de única fonte |

### 7.2 Fontes de Receita (Priorizadas)

| Modelo | Descrição | Viabilidade | Exemplo Referência |
|--------|-----------|-------------|-------------------|
| **Doações recorrentes (Patreon/OpenCollective/Pix)** | Apoiadores mensais (R$ 10-50) | Alta (baixa barreira) | Wikipedia, Marxists.org, Jacobin |
| **Doações únicas (campanhas pontuais)** | Metas específicas (ex: "traduzir Capital Vol.2") | Média | OCW MIT, Archive.org |
| **Cursos pagos com certificado** | Versão estendida + tutoria + certificado (conteúdo base gratuito) | Média-Alta | Freemium (OpenLearn, Coursera audit) |
| **Parcerias institucionais** | Universidades, sindicatos, fundações (grants, editais) | Média | Zinn Education (Rethinking Schools) |
| **Merchandising editorial** | Livros físicos (print-on-demand), posters, camisetas | Baixa-Média | Jacobin (print magazine) |
| **Serviços especializados** | Consultoria pedagógica, formação de formadores, curadoria | Baixa (início) | Lumen Learning |

### 7.3 Estrutura Jurídica Sugerida (Brasil)

| Opção | Prós | Contras |
|-------|------|---------|
| **Associação sem fins lucrativos (CNPJ)** | Recebe doações, grants públicos/editais, conta bancária, contrata; pode pleitear projetos incentivados (ex.: Lei Rouanet/editais culturais) após aprovação específica | Burocracia, contabilidade, assembleias (doações comuns de PF não são automaticamente dedutíveis no IR sem mecanismo legal específico) |
| **MEI / Microempresa (simples nacional)** | Simples, barato, pode emitir nota | Não recebe doações dedutíveis, fins lucrativos |
| **Fundo Patrimonial (Endowment)** | Perpetuidade, rendimentos financiam operações | Exige capital inicial alto (R$ 500k+) |

**Recomendação fase 1:** **Associação civil sem fins lucrativos** (estatuto com finalidade educacional/cultural) + **OpenCollective** para gestão transparente de doações (já usado por coletivos tech brasileiros).

### 7.4 Orçamento Estimado (Anual, BRL)

| Item | Custo (BRL) | Nota |
|------|-------------|------|
| Domínio (.com.br) | ~R$ 50 | Já registrado |
| Cloudflare Workers Free + CDN + SSL + WAF | R$ 0 | Free Plan — deploy direto do Git via Workers Builds, assets estáticos gratuitos |
| GitHub Actions (CI: lint/a11y/check) | R$ 0 | 2.000 min/mês grátis (ilimitado em repos públicos) |
| Contabilidade (associação) | R$ 2.400 - 4.800 | Contador mensal R$ 200-400 |
| Certificado digital (e-CNPJ) | R$ 250-400 | Para emissão de notas/recibos |
| Ferramentas tradução (Crowdin) | R$ 0 | Free para open source |
| Reserva/imprevistos | R$ 1.000 | |
| **Total Mínimo/Ano** | **~R$ 3.700 - 6.500** | **~R$ 300-540/mês** |

**Meta de doações:** 50 apoiadores × R$ 30/mês = R$ 1.500/mês (cobre custos + reserva para expansão).

---

## 8. Plano de Ação Imediato (Próximos 30 Dias)

| Semana | Entregável | Responsável |
|--------|------------|-------------|
| **1** | Repo GitHub + scaffold Astro 7.4 + Tailwind 4.3 + React 19.3 + Motion 14 + TS 6.0 + deploy Cloudflare Workers Static Assets | Dev |
| **1** | Config Cloudflare (DNS, SSL Full Strict, Cache Rules, WAF, `_headers`) | Dev |
| **1** | Content Collections schema (textos, cursos, glossario, analises) | Dev + Editor |
| **2** | IA + UX **Atlas Dialético**: acordeão espacial + grafo conceitual, folha de estudo com régua cronológica e minimapa, busca (Pagefind), glossário/footnotes popover, Modo Foco "Lanterna de Leitura", diagramas ISOTYPE e Linha do Tempo Dialética | Dev |
| **2** | 10 textos-piloto (Manifesto, Capital Intro, Salário/Preço/Valor, Estado e Revolução) | Editor + Voluntários |
| **2** | Páginas institucionais: Sobre, Apoie, FAQ, Acessibilidade | Editor |
| **3** | i18n structure pronta (PT-BR apenas, fallback ES/EN) | Dev |
| **3** | Auditoria WCAG 2.2 AA (axe + Lighthouse + manual) | Dev |
| **3** | SEO technical: sitemap, robots, JSON-LD, Search Console | Dev |
| **4** | Lançamento soft (beta privado); coleta feedback | Todos |
| **4** | Constituição associação + OpenCollective | Jurídico/Org |

---

## 9. Referências e Fontes Citadas

### Arquitetura de Informação & UX
1. Yale Usability - *Site Mapping and Information Architecture* — https://usability.yale.edu/ux/plan/establish-structure-findability/site-mapping-and-information-architecture
2. Web Style Guide - *Chapter 4: Information Architecture* — https://www.webstyleguide.com/4-information-architecture.html
3. Digital History (CHNM) - *Designing for the History Web* — https://chnm.gmu.edu/digitalhistory/designing/4.php.html
4. W3C - *Eight Principles of Information Architecture* — https://agupubs.onlinelibrary.wiley.com/doi/full/10.1002/bult.2010.1720360609

### Sites de Referência
5. Wikipedia - *Marxists Internet Archive* — https://en.wikipedia.org/wiki/Marxists_Internet_Archive
6. Marxists.org - *Introduction & Admin* — https://www.marxists.info/admin/intro/index.htm
7. Zinn Education Project - *About* — https://www.zinnedproject.org/about/
8. TeachingHistory.org - *Zinn Education Project Review* — https://teachinghistory.org/history-content/website-reviews/zinn-education-project/
9. Jacobin - *About* — https://jacobin.com/about
10. CJR - *The ABCs of Jacobin* — https://www.cjr.org/special_report/the-abcs-of-jacobin-socialist-magazine.php
11. New Left Review - *Project Jacobin (Bhaskar Sunkara)* — https://newleftreview.org/II/90/bhaskar-sunkara-project-jacobin

### Stack Tecnológica & Hospedagem
12. StackRates - *Free Hosting for Developers 2026* — https://stackrates.ai/blog/free-hosting-for-developers-2026/
13. Hosting Ranked - *Best Free Web Hosting 2026* — https://hosting-ranked.com/best-free-web-hosting/
14. TechWeirdo - *Free Tier and Cheap VPS 2026* — https://www.techweirdo.net/free-and-cheap-vps-that-actually-works/
15. Astro Docs - *Internationalization (i18n) Routing* — https://docs.astro.build/en/guides/internationalization/
16. Starlight - *Internationalization (i18n)* — https://starlight.astro.build/guides/i18n/
17. Hugo - *Multilingual (i18n) Sites* — https://gethugothemes.com/best-multilingual-hugo-i18n
18. Figma to Astro - *Astro vs Next.js vs Hugo* — https://figmatoastro.com/articles/astro-vs-nextjs-vs-hugo/
19. Software Online Review - *Static Site Generators Compared 2026* — https://software-online-review.com/2026/11/25/static-site-generators-compared-in-2026-astro-vs-next-js-vs-hugo/

### SEO Educacional/Acadêmico
20. Ahrefs - *Education SEO for Higher Education* — https://ahrefs.com/blog/education-seo/
21. Semrush - *Higher Education SEO: Ultimate Guide 2025* — https://www.semrush.com/blog/higher-education-seo/
22. Search Engine Journal - *SEO for Higher Education* — https://www.searchenginejournal.com/seo-for-higher-education/519354/
23. EAB - *The Higher Ed SEO Checklist: AI-Proof .edu Strategies* — https://eab.com/resources/blog/marketing-blog/the-higher-ed-seo-checklist/
24. Search Influence - *Higher Education SEO Trends 2026* — https://www.searchinfluence.com/blog/seo-higher-education-trends-in-2026-how-to-compete/

### Acessibilidade (WCAG)
25. W3C - *WCAG 2.2* — https://www.w3.org/TR/WCAG22/
26. W3C - *WCAG 2.1 Guidelines* — https://w3c.github.io/wcag/guidelines/
27. W3C - *Understanding SC 3.1.5 Reading Level (AAA)* — https://w3c.github.io/wcag/understanding/reading-level.html
28. WAI - *Understandable Content* — https://www.w3.org/WAI/perspective-videos/understandable/
29. DfE UK - *WCAG Overview* — https://accessibility.education.gov.uk/guidelines/wcag
30. ACM - *Accessibility Analysis of Educational Websites Using WCAG 2.0* — https://dl.acm.org/doi/full/10.1145/3696318

### Multilinguagem
31. Astro Docs - *i18n Routing* — https://docs.astro.build/en/guides/internationalization/
32. Starlight - *i18n Guide* — https://starlight.astro.build/guides/i18n/
33. CloudCannon - *What is Internationalization?* — https://cloudcannon.com/documentation/developer-articles/what-is-internationalization/
34. Phrase - *Astro.js Localization Guide* — https://phrase.com/blog/posts/astrojs-localization-multilingual-static-sites/

### Sustentabilidade OER / Modelo Educacional
35. MIT OCW - *About* — https://www.ocw.mit.edu/about/
36. Downes - *Models for Sustainable Open Educational Resources* — https://www.downes.ca/post/33401
37. UNESCO - *Exploring Sustainable OER Business Models* — https://www.unesco.org/en/articles/post-pandemic-learning-exploring-sustainable-open-education-resources-oer-business-models
38. JIME - *Sustainability Models for OER (2024 Dubai Declaration)* — https://jime.open.ac.uk/articles/10.5334/jime.1028
39. OER Starter Kit - *Sustaining OER Projects* — https://uidaho.pressbooks.pub/oerstarterkitpm/chapter/chapter-20-sustaining-oer-projects/
40. UNESCO Doc - *Nurturing Sustainability Models for OER* — https://unesdoc.unesco.org/ark:/48223/pf0000389038

---

## 10. Apêndice: Decisões Técnicas Resumidas (v2.2 Unificada)

| Decisão | Escolha | Racional |
|---------|---------|----------|
| **Framework** | Astro `7.4.14` (sem Starlight) | Content Collections (`astro/zod`), View Transitions, i18n nativo, Islands, MDX; `7.5.x` em cooldown até 18/12/2026 |
| **Runtime & Tipagem** | Node 26 LTS (fallback 24 LTS) + TypeScript `6.0.3` | Active LTS até 2029; TS 7 incompatível com `@astrojs/check` e `typescript-eslint` |
| **UI Interativa & Motion** | React `19.3.1` (`@astrojs/react`) + Motion `14.14.0` + `@floating-ui/react 0.27.20` | Ecossistema rico para acordeão, grafo, popovers, anotações e diagramas ISOTYPE; Motion 15 em cooldown de 90 dias |
| **Hospedagem & CDN** | Cloudflare Workers (Static Assets) + Cloudflare Free | Recomendação oficial da Cloudflare para novos projetos (em vez de Pages), custo zero, preview por branch, CDN global, SSL, WAF |
| **CMS** | Markdown/MDX + Git (GitHub) + PR workflow | Zero custo, versionamento, colaboração distribuída, sem lock-in |
| **Busca** | Pagefind `1.6.0` (build-time, client-side, zero infra) | Grátis, rápido, multilíngue, sem servidor |
| **Analytics** | Cloudflare Web Analytics (ou Umami self-hosted futuro) | Privacidade, sem cookies, LGPD compliant |
| **Formulários** | Cloudflare Workers + Resend/SendGrid free tier | Serverless, sem backend dedicado |
| **Imagens** | Astro Assets (build-time WebP/AVIF) | Otimização automática em build sem depender de recursos pagos (Cloudflare Polish) |
| **Fonts** | Self-hosted OFL (`Fraunces Variable`, `Source Serif 4 Variable`, `IBM Plex Sans`, `IBM Plex Mono`) | Performance, privacidade, leitura longa 19–21px, estética editorial suíça |
| **CSS** | Tailwind CSS `4.3.5` (`@tailwindcss/vite`, `@custom-variant`, `@theme`) | Design tokens unificados, 3 temas (Papel/Arquivo/Sépia) e 6 categorias validados WCAG 2.2 AA/AAA |
| **Deploy & Segurança** | GitHub → Workers Builds (`wrangler.jsonc`) + CI (`npm ci`, `npm audit`, `npm run lint`, `astro check`, `npm test`, `test:e2e`, `axe-core`) | Simples, atômico, rollback instantâneo, testes obrigatórios pré-commit (Husky) e cadeia de suprimentos verificada ([`POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md)) |

---

*Relatório vivo — atualizar conforme decisões de arquitetura forem validadas na fase de implementação.*