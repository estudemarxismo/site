# PRD — Documento de Requisitos de Produto (`estudemarxismo.com.br`)

**Versão:** 1.0 | **Data:** 12/12/2026 | **Status:** Aprovado via entrevista de negócio  
**Repositório:** `https://github.com/opedropontes/estudemarxismo`  
**Identidade Visual:** **Atlas Dialético** ([`Docs/DESIGN_DIRECTION.md`](./DESIGN_DIRECTION.md))  
**Políticas Obrigatórias:** Versões Estáveis/LTS, Testes Pré-Commit, Privacidade LGPD/GDPR & Curadoria `marxists.org` ([`Docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md))

---

## 1. Visão do Produto & Proposta de Valor

**estudemarxismo.com.br** é uma plataforma educacional **livre, gratuita, sem anúncios e sem área de membros/login**, dedicada ao estudo profundo do Marxismo em língua portuguesa (com arquitetura preparada para ES e EN).

O texto longo é o protagonista absoluto: a plataforma combina **ergonomia tipográfica para sessões de 30min–2h+**, **animações funcionais voltadas à concentração e didática (Atlas Dialético + ISOTYPE)**, **Trilhas de Estudo por perfil/tempo** e **conteúdo 100% auto-referenciado em grafo (estilo Obsidian)**, preservando integralmente a privacidade do leitor (LGPD/GDPR).

---

## 2. Personas / Perfis de Estudantes

| Perfil | Necessidade Principal | Como o Produto Atende |
|---|---|---|
| **Total Iniciante** | Não sabe por onde começar nem domina o vocabulário técnico | Diagnóstico "Por onde começar?" (3 perguntas), Trilha *Primeiros Passos*, guias "Como ler X", FAQ "Mitos & Dúvidas" e Glossário Crítico inline |
| **Estudante com Pouco Tempo** | Tem apenas 15–20 min/dia (ex.: transporte público) | Trilha *Estudo em Pílulas (15 min/dia)*, "Continuar de onde parou" local, Player de Áudio (Web Speech API / MP3) e modo PWA offline |
| **Estudante / Militante Intermediário** | Quer aprofundar obras clássicas com rigor e contexto histórico | Trilha *Guia para O Capital Vol. I*, Linha do Tempo Dialética + Explorador ISOTYPE, mini-quizzes de reflexão, citação ABNT e impressão em apostila |
| **Pesquisador / Avançado** | Busca conexões conceituais profundas, debates e referências cruzadas | Grafo Global/Local estilo Obsidian, backlinks automáticos, dossiês contemporâneos, perfis biográficos (incl. Marxismo brasileiro) e busca full-text `⌘K` |
| **Curioso** | Chegou por busca ou indicação querendo explorar sem compromisso | Home em Acordeão Espacial, botão "Explorar um conceito aleatório", resumos didáticos e leitura imediata sem cadastro |

---

## 3. Matriz de Recursos: MVP (v1) vs. Evolução (v2)

> Nenhuma funcionalidade planejada anteriormente foi removida; os itens abaixo definem a **prioridade de entrega** para garantir um lançamento MVP enxuto, excelente e de alto impacto.

### 3.1 Experiência de Leitura Longa & Acessibilidade
| Recurso | Prioridade | Issue |
|---|---|---|
| Prosa otimizada (`Source Serif 4`, 19–21px, leading `1.65`, `680px`), régua cronológica e minimapa geométrico | **MVP (v1)** | `#5` |
| **3 Temas WCAG 2.2 AA/AAA** (`Papel`, `Arquivo Escuro`, `Sépia`) + controle `A-/A+` + **Modo Foco ("Lanterna de Leitura")** | **MVP (v1)** | `#2`, `#6` |
| **Glossário Crítico inline (popover)** + **Notas de Rodapé popup** (IDs únicos, sem pular scroll) | **MVP (v1)** | `#7` |
| **Progresso de Leitura + "Continuar de onde parou"** 100% local (`localStorage` + `IndexedDB`), Export/Import Backup `.json` e "Limpar dados locais" | **MVP (v1)** | `#13` |
| **Modo Impressão Limpa (`@media print`)** para imprimir textos como apostila | **MVP (v1)** | `#5` |
| **Copiar Citação Bibliográfica (ABNT)** + copiar link direto da seção | **MVP (v1)** | `#5` |
| **Anotações e Grifos pessoais offline** (`IndexedDB` + exportação Markdown/JSON) | **v2 (Pós-MVP)** | `#13` |
| **Textos Paralelos bilíngues** (`Português / Original` lado a lado) | **v2 (Pós-MVP)** | `#13` |

### 3.2 Trilhas de Estudo & Grafo de Conhecimento (Obsidian-style)
| Recurso | Prioridade | Issue |
|---|---|---|
| **Trilhas por perfil/disponibilidade:** Total Iniciante, Pouco Tempo (`15 min/dia`), Intermediário e Avançado | **MVP (v1)** | `#10`, `#14`, `#21` |
| Etapas ordenadas com tempo estimado, pré-requisitos, ritmo sugerido (`"conclua em 14 dias"`) e check automático ao concluir | **MVP (v1)** | `#21` |
| **Perguntas de reflexão / mini-quiz** ao fim de cada etapa para fixação (estado salvo localmente) | **MVP (v1)** | `#21` |
| **Diagnóstico rápido "Por onde começar?"** (3 perguntas → recomenda a trilha ideal) | **MVP (v1)** | `#21` |
| **Conteúdo 100% auto-referenciado** (`pre_requisitos`, `proximo_topico`, `conceitos_chave`, `relacionados`, **backlinks automáticos** + validação Zod/Vitest) | **MVP (v1)** | `#10` |
| **Visão de Grafo Local** (em cada texto/verbete) + **Grafo Global (`/mapa-do-conhecimento/`)** destacando nós já concluídos pelo leitor + modo lista acessível por teclado | **MVP (v1)** | `#21` |
| Exportar roteiro da trilha em Markdown/PDF para grupos de estudo | **v2 (Pós-MVP)** | `#21` |

### 3.3 Descoberta, Multimídia & Offline
| Recurso | Prioridade | Issue |
|---|---|---|
| Home **Atlas Dialético** (Acordeão Espacial de 6 pranchas + Grafo Conceitual) + responsividade Mobile (`375px`, bottom sheets) | **MVP (v1)** | `#4`, `#9` |
| **Busca global instantânea (`⌘K` — Pagefind)** com filtros por autor, tema, período, nível e tempo de leitura | **MVP (v1)** | `#11` |
| **Linha do Tempo Dialética** (Marcos Teóricos × Históricos) + **Explorador ISOTYPE** | **MVP (v1)** | `#12` |
| **Botão "Explorar um conceito aleatório"** para leitores curiosos | **MVP (v1)** | `#21` |
| **Diagramas ISOTYPE animados passo a passo** + **Videoaulas externas (`youtube-nocookie` click-to-load facade)** + **curadoria de podcasts/aulas por tema** | **MVP (v1)** | `#8` |
| **Áudio / Narração dos textos:** player nativo **Web Speech API** (100% dos textos, local, custo zero) + suporte opcional a áudio gravado (`.mp3`/`.opus`) para obras-chave | **MVP (v1)** | `#23` |
| **PWA Instalável** (ler no celular e acessar textos já visitados offline no transporte) | **MVP (v1)** | `#23` |

### 3.4 Acervo Editorial, Comunidade & Sustentabilidade
| Recurso | Prioridade | Issue |
|---|---|---|
| **Textos clássicos triados do `marxists.org`** (Domínio Público / `CC BY-SA` de voluntários, bloco automático de atribuição e revisão de traduções sob a LDA) | **MVP (v1)** | `#10`, `#14` |
| **Formatos editoriais autorais:** Guias introdutórios ("Como ler X"), Análises/Dossiês contemporâneos, Perfis biográficos (incl. Marxismo brasileiro: Clóvis Moura, Caio Prado Jr. etc.) e **"Mitos & Dúvidas Frequentes" (FAQ)** | **MVP (v1)** | `#14` |
| **Feed RSS/Atom** (acompanhar novos textos sem coleta de e-mail — zero LGPD) | **MVP (v1)** | `#23` |
| **Link "Sugerir melhoria / contribuir"** via GitHub em cada página + guia simples de contribuição editorial | **MVP (v1)** | `#14` |
| Páginas institucionais: `/sobre/`, `/apoie/` (transparente e discreta), `/acessibilidade/` e `/privacidade/` | **MVP (v1)** | `#14`, `#17` |
| Lançamento **100% PT-BR** com estrutura Astro i18n preparada para **ES** e **EN** | **MVP (v1)** (ES/EN conteúdo em **v2**) | `#16` |

---

## 4. Requisitos Não-Funcionais Obrigatórios (Guardrails)

1. **Segurança & Versões Estáveis/LTS:** apenas linhas estáveis/LTS (Node 26 LTS, Astro `7.4.14`, TS `6.0.3`, React `19.3.1`, Motion `14.14.0`, Tailwind `4.3.5`, Vitest `5.1.2`, Playwright `1.65.2`), cooldown `7d`/`90d`, pinagem exata e `Cloudflare Workers (Static Assets)` — ver [`Docs/POLITICA_VERSOES_SEGURANCA.md`](./POLITICA_VERSOES_SEGURANCA.md).
2. **Testes Obrigatórios & Gate Pré-Commit:** todo código implementado deve ter testes automatizados (`Vitest` + `Testing Library` + `Playwright`) e passar em `npm run lint`, `npx astro check` e `npm test` antes de qualquer commit (`Husky pre-commit`), seguido de `git push` imediato.
3. **Privacidade by Design (LGPD & GDPR):** zero área de membros/login, zero cookies de rastreamento, fontes 100% self-hosted, *click-to-load facade* em vídeos externos e Cloudflare Web Analytics sem cookies.
4. **Acessibilidade & Performance:** WCAG 2.2 AA (AAA no texto corrido dos 3 temas), navegação 100% por teclado, `prefers-reduced-motion`, LCP < 2.0s, CLS < 0.05 e INP < 100ms.
5. **Licenciamento Aberto:** **`CC BY-SA 4.0`** (compatível com o *ShareAlike* do `marxists.org`).
6. **Gate de Design UI (Figma / FigCraft):** toda a UI do **Atlas Dialético** (Design System/Variables, telas Desktop, Tablet e Mobile nos 3 temas e protótipo navegável) deve ser construída e aprovada na **Fase 1.5** (Issues `#25`, `#26`, `#27`) antes da implementação visual em código na Fase 2.
