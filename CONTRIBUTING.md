# Guia de Contribuição Editorial e Técnica — Estude Marxismo

Obrigado pelo interesse em colaborar com o **Estude Marxismo** — uma plataforma livre, gratuita, sem fins lucrativos e sob licença aberta **CC BY-SA 4.0**.

Você **não precisa saber programar** para contribuir.

---

## 1. Contribuir sem programar (sugestões, revisão e novos temas)

Abra uma issue em [github.com/opedropontes/estudemarxismo/issues/new](https://github.com/opedropontes/estudemarxismo/issues/new) informando:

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

Antes de enviar qualquer material, confira a Seção 9 de `Docs/POLITICA_VERSOES_SEGURANCA.md`:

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
