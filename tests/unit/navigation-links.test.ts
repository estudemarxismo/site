import { describe, it, expect } from 'vitest';
import { NAV_ITEMS, START_CTA, type NavItem } from '../../src/data/navigation';
import { isValidInternalRoute, isInternalRoute, normalizeInternalPath } from '../../src/lib/site-routes';

/**
 * Validação automática dos links internos do cabeçalho (issue #12).
 *
 * Garante que todo `href` de `NAV_ITEMS` (incluindo submenus) e o CTA de início
 * apontam para rotas conhecidas do portal — é o gate que o PR do CMS deve manter
 * verde ao publicar uma alteração estrutural.
 */
function collectItems(items: readonly NavItem[]): NavItem[] {
  return items.flatMap((item) => [item, ...(item.children ? collectItems(item.children) : [])]);
}

describe('rotas internas do site (site-routes)', () => {
  it('normaliza barras, query e âncora', () => {
    expect(normalizeInternalPath('/')).toBe('/');
    expect(normalizeInternalPath('/sobre')).toBe('/sobre/');
    expect(normalizeInternalPath('/sobre?x=1')).toBe('/sobre/');
    expect(normalizeInternalPath('/trilhas/#diagnostico')).toBe('/trilhas/');
  });

  it('aceita rotas estáticas e dinâmicas, e recusa o resto', () => {
    expect(isValidInternalRoute('/')).toBe(true);
    expect(isValidInternalRoute('/textos/')).toBe(true);
    expect(isValidInternalRoute('/mapa-do-conhecimento/')).toBe(true);
    expect(isInternalRoute('/estudo/o-capital/').valid).toBe(true);
    expect(isInternalRoute('/analises/como-ler/').valid).toBe(true);
    expect(isInternalRoute('/trilhas/').valid).toBe(true);

    expect(isValidInternalRoute('/nao-existe/')).toBe(false);
    expect(isValidInternalRoute('sobre/')).toBe(false);
    expect(isInternalRoute('/pagina-inventada/').reason).toBeTruthy();
  });
});

describe('navegação do cabeçalho — integridade dos links (#12)', () => {
  it('todo href de NAV_ITEMS (e submenus) é uma rota interna válida', () => {
    const all = collectItems(NAV_ITEMS);
    expect(all.length).toBeGreaterThanOrEqual(NAV_ITEMS.length);
    for (const item of all) {
      const check = isInternalRoute(item.href);
      expect(check.valid, `${item.label} → ${item.href}: ${check.reason ?? ''}`).toBe(true);
      expect(item.label.trim().length, `rótulo vazio em ${item.href}`).toBeGreaterThan(0);
    }
  });

  it('o CTA de início aponta para uma rota interna válida', () => {
    expect(isValidInternalRoute(START_CTA.href.split('#')[0])).toBe(true);
    expect(START_CTA.label.trim().length).toBeGreaterThan(0);
  });

  it('sem item duplicado por href no nível principal', () => {
    const hrefs = NAV_ITEMS.map((item) => item.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });
});
