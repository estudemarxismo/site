import { describe, it, expect } from 'vitest';
import { FAQ_GROUPS } from '../../src/data/faq';
import { isExternalHref, isInternalRoute } from '../../src/lib/site-routes';

/**
 * Integridade do FAQ estruturado (issue #14 / Fase 3.3).
 *
 * O FAQ passou a consumir `src/data/faq.ts` (gerado pelo CMS). Estes testes
 * travam (a) os grupos vigentes e a ordem, (b) a consistência dos itens
 * (pergunta/resposta e par rótulo↔destino) e (c) os links de aprofundamento
 * contra o registro canônico de rotas do portal.
 */
describe('FAQ estruturado — integridade (#14)', () => {
  it('tem os grupos vigentes do portal, nesta ordem', () => {
    expect(FAQ_GROUPS.map((group) => group.id)).toEqual(['comecar', 'mitos', 'plataforma']);
    expect(FAQ_GROUPS.map((group) => group.title)).toEqual([
      'Por onde começar e como estudar',
      'Esclarecendo equívocos comuns sobre o marxismo',
      'Privacidade, progresso e contribuição',
    ]);
  });

  it('não repete ids de grupo e cada grupo tem pelo menos uma pergunta', () => {
    const ids = FAQ_GROUPS.map((group) => group.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const group of FAQ_GROUPS) {
      expect(group.eyebrow.trim().length, `eyebrow vazio em ${group.id}`).toBeGreaterThan(0);
      expect(group.title.trim().length, `título vazio em ${group.id}`).toBeGreaterThan(0);
      expect(group.items.length, `grupo ${group.id} sem perguntas`).toBeGreaterThan(0);
    }
  });

  it('toda pergunta tem enunciado e resposta não vazios', () => {
    for (const group of FAQ_GROUPS) {
      group.items.forEach((item, index) => {
        expect(
          item.question.trim().length,
          `pergunta vazia em ${group.id}[${index}]`,
        ).toBeGreaterThan(0);
        expect(item.answer.trim().length, `resposta vazia em ${group.id}[${index}]`).toBeGreaterThan(
          0,
        );
      });
    }
  });

  it('rótulo e destino de aprofundamento vêm sempre em par', () => {
    for (const group of FAQ_GROUPS) {
      for (const item of group.items) {
        const hasLabel = Boolean(item.linkLabel?.trim());
        const hasHref = Boolean(item.linkHref?.trim());
        expect(hasLabel, `linkLabel sem linkHref: "${item.question}"`).toBe(hasHref);
      }
    }
  });

  it('todo link de aprofundamento resolve para uma rota do portal (ou é externo)', () => {
    for (const group of FAQ_GROUPS) {
      for (const item of group.items) {
        if (!item.linkHref) continue;
        if (isExternalHref(item.linkHref)) continue;
        const check = isInternalRoute(item.linkHref);
        expect(check.valid, `${item.linkHref}: ${check.reason ?? ''}`).toBe(true);
      }
    }
  });
});
