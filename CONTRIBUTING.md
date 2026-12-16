# Guia de Contribuição Editorial e Técnica — Estude Marxismo

Obrigado pelo interesse em colaborar com o **Estude Marxismo** — uma plataforma livre, gratuita, sem fins lucrativos e sob licença aberta **CC BY-SA 4.0**.

Você **não precisa saber programar** para contribuir.

---

## 1. Contribuir sem programar (sugestões, revisão e novos temas)

Abra uma issue em [github.com/estudemarxismo/site/issues/new](https://github.com/estudemarxismo/site/issues/new) informando:

- A página ou texto em questão (URL ou título);
- O problema encontrado (erro de digitação, nota de tradução, link quebrado, barreira de acessibilidade) ou a sugestão de novo verbete, texto ou referência externa.

---

## 2. Contribuir com textos, verbetes, guias ou trilhas (Pull Request)

Todo o conteúdo editorial vive em `src/content/` e é validado automaticamente em tempo de build via **Zod (`astro/zod`)**:

| Tipo de conteúdo | Diretório | Formato |
|---|---|---|
| Textos clássicos curados | `src/content/textos/pt-br/` | `.mdx` |
| Guias ("Como ler X"), dossiês e perfis biográficos | `src/content/analises/pt-br/` | `.mdx` |
| Verbetes do Glossário Crítico | `src/content/glossario/pt-br/` | `.md` |
| Trilhas de estudo | `src/content/trilhas/pt-br/` | `.json` |
| Marcos da Linha do Tempo | `src/content/timeline/pt-br/` | `.json` |

### Regra obrigatória de Direitos Autorais (Lei nº 9.610/1998 & MIA)

Antes de enviar qualquer material, confira a Seção 9 de `docs/POLITICA_VERSOES_SEGURANCA.md`:

1. **Domínio Público ou `CC BY-SA` de voluntários do Marxists Internet Archive (MIA):** permitido publicar mediante atribuição completa (`fonte_nome`, `fonte_url`, `tradutores`, `transcritores_mia`, `licenca` e `revisao_direitos_autorais: true`).
2. **Traduções ou obras com copyright de terceiros (editoras/herdeiros):** **não copie** o texto integral. Publique um guia de leitura autoral (`tipo: 'guia'` em `src/content/analises/pt-br/`) com link externo de referência.

### Validação local antes de abrir o Pull Request

```bash
npm ci
npm run lint
npx astro check
npm test
npm run build
```

Os testes de integridade validam automaticamente todos os schemas Zod, licenças/créditos MIA, referências entre slugs (`pre_requisitos`, `conceitos_chave`, `relacionados`, `etapas`) e ausência de ciclos em `pre_requisitos`.

---

## 3. Política de Changelog e Releases

O arquivo [`CHANGELOG.md`](CHANGELOG.md) segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Versionamento Semântico](https://semver.org/lang/pt-BR/) no formato **`v0.y.z`** enquanto estiver em beta.

- **Todo Pull Request de `feat` ou `fix` deve adicionar a sua linha na seção `[Unreleased]` do `CHANGELOG.md`**, citando a Issue quando fizer sentido (ex.: `#48`). Mudanças em `docs`, `chore` e `ci` são bem-vindas, mas opcionais.
- **Categorias:** `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security` (nesta ordem). Escreva no imperativo, curto e objetivo.
- **Releases:** são criadas por **tag anotada `v0.y.z`** + Release no GitHub, com **notas geradas automaticamente** a partir dos **commits reais** do intervalo desde a tag anterior, agrupadas por tipo de Conventional Commit (`feat`, `fix`, `docs`, `ci`, `chore`…). As notas **não** vêm de Pull Requests (este repositório usa commits diretos em `main`). Por isso, **escreva mensagens de commit no padrão `tipo(escopo): descrição`** e cite a Issue (`#NN`) quando fizer sentido — é o que aparece publicamente nas notas da release. O corte é manual, feito pelo workflow [`.github/workflows/cut-release.yml`](.github/workflows/cut-release.yml):

  ```bash
  gh workflow run cut-release.yml -f bump=minor   # v0.y.z → próxima minor
  gh workflow run cut-release.yml -f bump=patch   # v0.y.z → próxima patch
  ```

- **Não** edite manualmente o histórico já publicado; ao cortar uma release, o bloco `[Unreleased]` é consolidado e o workflow cuida da tag e das notas.
