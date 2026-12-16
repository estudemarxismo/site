# Guia de Uso para Escritores e Editores — `estudemarxismo.com.br`

Este guia explica, passo a passo e sem jargões técnicos, como criar, revisar e publicar novos conteúdos no **Estude Marxismo**, garantindo que tudo apareça automaticamente nos índices, no Glossário, na Linha do Tempo, nas Trilhas, na Busca (`Ctrl+K`) e no Mapa do Conhecimento.

---

## 1. Onde ficam os 5 tipos de conteúdo

Todos os arquivos de conteúdo em português ficam dentro de `src/content/`:

| Tipo de conteúdo | Pasta (`pt-br`) | Formato | Rota gerada no site |
|---|---|---|---|
| **1. Textos clássicos** | `src/content/textos/pt-br/` | `.mdx` | `/estudo/<slug>/` |
| **2. Análises, guias, biografias e dossiês** | `src/content/analises/pt-br/` | `.mdx` | `/analises/<slug>/` |
| **3. Verbetes do Glossário** | `src/content/glossario/pt-br/` | `.mdx` | `/glossario/#<slug>` |
| **4. Trilhas de Estudo** | `src/content/trilhas/pt-br/` | `.json` | `/trilhas/<slug>/` |
| **5. Marcos da Linha do Tempo** | `src/content/timeline/pt-br/` | `.json` | `/linha-do-tempo/#<slug>` |

### Regra de ouro para nomes de arquivos (Slugs)
- Use apenas **letras minúsculas, números e hífens**, sem acentos nem espaços.
- Exemplo correto: `o-capital-a-mercadoria.mdx`, `mais-valia.mdx`, `1867-o-capital.json`.
- O nome do arquivo (sem a extensão) define o **slug** usado em `pre_requisitos`, `conceitos_chave`, `proximo_topico` e `relacionados`.

---

## 2. Valores padrão aceitos nos metadados (Frontmatter)

Todo arquivo `.mdx` começa com um bloco entre `---` e `---` chamado *frontmatter*. O site valida esses campos automaticamente antes de publicar.

### Categorias principais (`categoria_principal`)
Escolha exatamente um destes 6 identificadores:
1. `materialismo-historico` — `01 Materialismo Histórico`
2. `economia-politica` — `02 Economia Política`
3. `filosofia-dialetica` — `03 Filosofia & Dialética`
4. `historia-movimentos` — `04 História & Movimentos`
5. `teoria-critica` — `05 Teoria Crítica`
6. `questao-nacional-colonial` — `06 Questão Nacional & Colonial`

### Níveis de leitura (`nivel_leitura`)
- `iniciante` | `intermediario` | `avancado`

### Licenças e Procedência (Obrigatório)
- `status`: `"publicado"` (visível no site) ou `"rascunho"` (em edição).
- `licenca`: `"Dominio Publico"` ou `"CC BY-SA 4.0"`.
- `fonte_nome`: ex. `"Marxists Internet Archive (MIA)"` ou `"Autoral — Estude Marxismo"`.
- `fonte_url`: URL completa de origem (**obrigatória** sempre que `fonte_nome` citar o MIA).
- `tradutores`: lista de nomes (`["Nome 1", "Nome 2"]`, ou `[]`).
- `transcritores_mia`: lista de voluntários do MIA (`[]` se não aplicável).
- `revisao_direitos_autorais`: precisa ser `true` para publicar (`status: "publicado"`).

> **Cuidado com direitos autorais no Brasil (Lei nº 9.610/1998):** mesmo quando o autor original já está em domínio público (como Marx ou Engels), **a tradução tem direito autoral próprio**. Só importe texto integral do `marxists.org` quando a tradução também for domínio público ou `CC BY-SA` de voluntários. Para livros com tradução protegida por editora, crie um **Guia de Leitura** em `src/content/analises/pt-br/`.

---

## 3. Passo a passo por tipo de conteúdo

### 3.1. Criar um Texto Clássico (`src/content/textos/pt-br/<slug>.mdx`)

```mdx
---
titulo: "Salário, Preço e Lucro"
titulo_curto: "Salário, Preço"
resumo: "Intervenção de Karl Marx em 1865 demonstrando por que a luta sindical por salários é legítima e explicando valor e mais-valia."
autor: "Karl Marx"
autor_slug: "karl-marx"
ano: 1865
idioma: "pt-br"
categoria_principal: "economia-politica"
nivel_leitura: "iniciante"
tempo_leitura_min: 18
pre_requisitos: ["teses-sobre-feuerbach"]
proximo_topico: "o-capital-a-mercadoria"
conceitos_chave: ["mais-valia", "forca-de-trabalho", "valor-trabalho"]
relacionados: ["manifesto-do-partido-comunista"]
# Opcional: áudio narrado gravado em MP3/Opus
# audio_url: "/audio/salario-preco-e-lucro.mp3"
# audio_narrador: "Equipe Estude Marxismo"
# audio_duracao: "18 min"
# Opcional: diagramas ISOTYPE no final da leitura
# diagramas:
#   - id: "circuito-capital"
#     titulo: "Circuito do Capital (D — M — D')"
#     tipo: "dmd" # ou "jornada"
# Opcional: videoaula complementar (carrega só após clique do leitor)
# video:
#   id: "aula-salario-preco-lucro"
#   youtubeId: "ID_DO_VIDEO"
#   titulo: "Introdução a Salário, Preço e Lucro"
#   palestrante: "Nome da Pessoa"
#   duracao: "22 min"
#   resumo: "Explicação introdutória sobre valor, salário e mais-valia."
status: "publicado"
licenca: "Dominio Publico"
fonte_nome: "Marxists Internet Archive (MIA)"
fonte_url: "https://www.marxists.org/portugues/marx/1865/salario/index.htm"
tradutores: ["Tradução de domínio público / MIA"]
transcritores_mia: []
revisao_direitos_autorais: true
---

## 1. Introdução histórica

Escreva o texto em Markdown normalmente usando `##` para seções principais e `###` para subseções.
```

---

### 3.2. Criar uma Análise, Guia, Biografia ou Dossiê (`src/content/analises/pt-br/<slug>.mdx`)

Igual ao texto clássico, acrescentando o campo `tipo`:
- `tipo`: `"guia"` | `"dossie"` | `"biografia"` | `"ensaio"`

```mdx
---
titulo: "Como ler Os Condenados da Terra"
titulo_curto: "Guia: Fanon"
tipo: "guia"
resumo: "Roteiro didático para acompanhar os conceitos de violência colonial, burguesia nacional e descolonização em Frantz Fanon."
autor: "Equipe Estude Marxismo"
autor_slug: "equipe-estude-marxismo"
ano: 2026
idioma: "pt-br"
categoria_principal: "questao-nacional-colonial"
nivel_leitura: "intermediario"
tempo_leitura_min: 14
pre_requisitos: []
proximo_topico: "dossie-brasil-dependencia-e-desigualdade"
conceitos_chave: ["colonialismo", "imperialismo"]
relacionados: []
status: "publicado"
licenca: "CC BY-SA 4.0"
fonte_nome: "Autoral — Estude Marxismo"
tradutores: []
transcritores_mia: []
revisao_direitos_autorais: true
---
```

---

### 3.3. Criar um Verbete no Glossário (`src/content/glossario/pt-br/<slug>.mdx`)

```mdx
---
termo: "Mais-valia"
definicao_curta: "Parcela do valor produzido pela classe trabalhadora além do necessário para repor o valor de sua própria força de trabalho."
idioma: "pt-br"
categoria_principal: "economia-politica"
nivel_leitura: "iniciante"
tempo_leitura_min: 4
pre_requisitos: ["forca-de-trabalho"]
conceitos_chave: ["trabalho-abstrato", "jornada-de-trabalho"]
relacionados: ["o-capital-a-mercadoria"]
status: "publicado"
licenca: "CC BY-SA 4.0"
fonte_nome: "Autoral — Estude Marxismo"
tradutores: []
transcritores_mia: []
revisao_direitos_autorais: true
---

Explicação aprofundada do conceito, exemplos práticos e contexto histórico.
```

> **Dica:** Assim que o verbete existe em `src/content/glossario/pt-br/`, o site calcula automaticamente os **backlinks** (quais textos e análises citam aquele conceito) e o inclui no Mapa do Conhecimento.

---

### 3.4. Criar ou editar uma Trilha de Estudo (`src/content/trilhas/pt-br/<slug>.json`)

Os campos principais de uma trilha são:
- `perfil`: `"total-iniciante"` | `"pouco-tempo"` | `"intermediario"` | `"avancado"`
- `etapas`: lista ordenada (`ordem: 1, 2, 3...`), cada etapa apontando `ref` para o **slug exato** de um texto ou análise existente, com `tempo_min`, `objetivo`, `pergunta_reflexao` (opcional) e `quiz` (opcional, com `resposta_correta` começando em `0`).

```json
{
  "titulo": "Primeiros Passos",
  "resumo": "Roteiro introdutório para compreender os fundamentos do marxismo sem pressupor leitura prévia.",
  "perfil": "total-iniciante",
  "ritmo_sugerido": "3 leituras · 25–35 min cada",
  "tempo_total_min": 90,
  "idioma": "pt-br",
  "categoria_principal": "materialismo-historico",
  "pre_requisitos": [],
  "etapas": [
    {
      "ordem": 1,
      "titulo": "Teses sobre Feuerbach",
      "ref": "teses-sobre-feuerbach",
      "tempo_min": 15,
      "objetivo": "Entender a virada prática da filosofia marxista.",
      "pergunta_reflexao": "O que significa dizer que a essência humana é o conjunto das relações sociais?",
      "quiz": {
        "pergunta": "Na 11ª Tese sobre Feuerbach, qual tarefa Marx propõe à filosofia?",
        "opcoes": [
          "Interpretar o mundo de forma neutra",
          "Transformar o mundo a partir da práxis",
          "Substituir a economia pela metafísica"
        ],
        "resposta_correta": 1,
        "explicacao": "Marx critica o materialismo contemplativo e afirma que os filósofos apenas interpretaram o mundo; trata-se de transformá-lo."
      }
    }
  ],
  "status": "publicado",
  "licenca": "CC BY-SA 4.0",
  "fonte_nome": "Autoral — Estude Marxismo",
  "tradutores": [],
  "transcritores_mia": [],
  "revisao_direitos_autorais": true
}
```

---

### 3.5. Criar um Marco na Linha do Tempo (`src/content/timeline/pt-br/<slug>.json`)

- `trilha_temporal`: `"teorico"` (obras, conceitos, publicações) ou `"historico"` (revoluções, greves, eventos).
- `explorador_isotype` *(opcional)*: cria a **Síntese Visual** clicável abaixo do marco nas variantes `"workday"`, `"polarity"` ou `"sequence"`.

---

## 4. Recursos Editoriais Especiais dentro de arquivos `.mdx`

### Passagem no Idioma Original (Botão `Exibir Original`)
Importe o componente no topo do `.mdx` (logo após o segundo `---`) e envolva o trecho traduzido:

```mdx
import TextoParalelo from '../../../components/mdx/TextoParalelo.astro';

<TextoParalelo
  idiomaOriginal="Alemão"
  langOriginal="de"
  referencia="MEW 23, p. 49"
  original="Die Aufeinanderfolge dieser Gestalten..."
>
  A sucessão dessas formas...
</TextoParalelo>
```

### Notas de Rodapé Interativas (`NotaRef` e `NotaItem`)
Permitem abrir a nota em popover ao clicar no número e também listar as notas no rodapé da leitura:

```mdx
import NotaRef from '../../../components/mdx/NotaRef.astro';
import NotaItem from '../../../components/mdx/NotaItem.astro';

Texto principal com explicação<NotaRef id="1" />.

<NotaItem id="1">
  Texto completo da nota de rodapé.
</NotaItem>
```

---

## 5. Como testar antes de publicar

No terminal, dentro da pasta do projeto:

1. **Ver ao vivo enquanto escreve:**
   ```sh
   npm run dev
   ```
   Abra `http://localhost:4321` no navegador.
2. **Validar erros de frontmatter, links ou slugs quebrados:**
   ```sh
   npm run check
   ```
   *(O comando verifica todos os `.mdx` e `.json` contra as regras do site; se faltar `fonte_url` do MIA ou um slug em `pre_requisitos` estiver errado, ele avisa exatamente a linha.)*
3. **Gerar o site completo com busca Pagefind:**
   ```sh
   npm run build
   ```
4. **Enviar para revisão no GitHub:** crie um branch ou Pull Request com sua alteração. O pipeline automático (`CI`) valida tudo antes de ir ao ar em `https://estudemarxismo.com.br`.
