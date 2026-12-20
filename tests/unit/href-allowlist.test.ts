// @vitest-environment node
import { describe, it, expect } from 'vitest';
import {
  classifyHref,
  externalLinkRel,
  isAllowedHref,
  HREF_POLICY_MESSAGE,
} from '../../src/lib/site-routes';
import { NAV_ITEMS, START_CTA, type NavItem } from '../../src/data/navigation';
import { FOOTER_GROUPS } from '../../src/data/footer';
import { FAQ_GROUPS } from '../../src/data/faq';

/**
 * Guard de **allowlist de esquema** dos hrefs da estrutura (achado W3 do review
 * `webmaster-endpoints-review`, follow-up no repositório `site`).
 *
 * `SiteHeader`/`SiteFooter`/FAQ renderizam os destinos de
 * `src/data/{navigation,footer,faq}.ts` **crus** em `<a href={…}>`. O CMS já
 * recusa `javascript:`/`data:` na borda e nos serializadores, mas os módulos são
 * arquivos versionados: uma edição manual (ou uma regressão no serializador)
 * voltaria a publicar o vetor. Este teste é a segunda camada — roda no `npm test`
 * (gate da CI), então um href fora da allowlist não chega ao deploy.
 *
 * Allowlist (espelho de `classifyHref` do CMS, `apps/api/src/services/site-routes.ts`):
 * `https://`, `http://`, `mailto:`, `tel:`, caminho interno `/…` e âncora `#…`.
 */

/** Um href da estrutura com a origem legível (para a mensagem de falha). */
interface HrefEntry {
  /** Onde o href vive (ex.: `NAV_ITEMS[1]`, `FAQ_GROUPS[mitos].items[2]`). */
  origin: string;
  /** Rótulo exibido ao usuário. */
  label: string;
  /** Destino cru renderizado no atributo `href`. */
  href: string;
}

/** Coleta os hrefs de uma lista de itens de navegação, descendo pelos submenus. */
function collectNavEntries(items: readonly NavItem[], origin = 'NAV_ITEMS'): HrefEntry[] {
  return items.flatMap((item, index) => [
    { origin: `${origin}[${index}]`, label: item.label, href: item.href },
    ...(item.children ? collectNavEntries(item.children, `${origin}[${index}].children`) : []),
  ]);
}

/** Coleta **todos** os hrefs da estrutura do portal (nav, CTA, rodapé e FAQ). */
function collectStructureEntries(): HrefEntry[] {
  return [
    ...collectNavEntries(NAV_ITEMS),
    { origin: 'START_CTA', label: START_CTA.label, href: START_CTA.href },
    ...FOOTER_GROUPS.flatMap((group, groupIndex) =>
      group.links.map((link, linkIndex) => ({
        origin: `FOOTER_GROUPS[${groupIndex}].links[${linkIndex}]`,
        label: `${group.title} · ${link.label}`,
        href: link.href,
      })),
    ),
    ...FAQ_GROUPS.flatMap((group) =>
      group.items.flatMap((item, itemIndex) =>
        item.linkHref === undefined
          ? []
          : [
              {
                origin: `FAQ_GROUPS[${group.id}].items[${itemIndex}]`,
                label: item.linkLabel ?? item.question,
                href: item.linkHref,
              },
            ],
      ),
    ),
  ];
}

/** Filtra os hrefs fora da allowlist, devolvendo uma linha legível por violação. */
function findViolations(entries: readonly HrefEntry[]): string[] {
  return entries
    .filter((entry) => !isAllowedHref(entry.href))
    .map(
      (entry) =>
        `${entry.origin} · "${entry.label}" → ${JSON.stringify(entry.href)}: ${HREF_POLICY_MESSAGE}`,
    );
}

describe('allowlist de esquema dos hrefs (classifyHref)', () => {
  it('aceita https, http, mailto, tel, caminho interno e âncora', () => {
    expect(classifyHref('https://www.marxists.org/')).toBe('external');
    expect(classifyHref('http://localhost:4321/sobre/')).toBe('external');
    expect(classifyHref('mailto:contato@estudemarxismo.com.br')).toBe('external');
    expect(classifyHref('tel:+5511999999999')).toBe('external');
    expect(classifyHref('/sobre/')).toBe('internal');
    expect(classifyHref('/trilhas/#diagnostico')).toBe('internal');
    expect(classifyHref('#conteudo')).toBe('anchor');
    expect(classifyHref('  /textos/  ')).toBe('internal');
  });

  it('recusa esquemas executáveis, protocol-relative e destino relativo sem barra', () => {
    for (const href of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
      'blob:https://evil.example/uuid',
      '//evil.example/fake',
      'foo/bar',
      'https://', // absoluta sem host
      'mailto:',
    ]) {
      expect(isAllowedHref(href), `deveria recusar ${JSON.stringify(href)}`).toBe(false);
    }
  });

  it('recusa o bypass por espaço ou caractere de controle (o parser de URL os descarta)', () => {
    for (const href of ['java\tscript:alert(1)', 'java\nscript:alert(1)', 'java\rscript:alert(1)', 'javascript :alert(1)', '/sobre /x', '\u0000/sobre']) {
      expect(isAllowedHref(href), `deveria recusar ${JSON.stringify(href)}`).toBe(false);
    }
  });

  it('trata vazio e âncora sem destino como fora da allowlist', () => {
    expect(isAllowedHref('')).toBe(false);
    expect(isAllowedHref('   ')).toBe(false);
    expect(classifyHref('#')).toBeNull();
  });
});

describe('rel dos links externos da estrutura (externalLinkRel)', () => {
  it('devolve noopener noreferrer só para destinos externos', () => {
    expect(externalLinkRel('https://www.marxists.org/')).toBe('noopener noreferrer');
    expect(externalLinkRel('mailto:contato@estudemarxismo.com.br')).toBe('noopener noreferrer');
    expect(externalLinkRel('/sobre/')).toBeUndefined();
    expect(externalLinkRel('#conteudo')).toBeUndefined();
    expect(externalLinkRel('javascript:alert(1)')).toBeUndefined();
  });

  it('nenhum link da estrutura hoje precisa de rel externo (todos são internos)', () => {
    const external = collectStructureEntries().filter(
      (entry) => externalLinkRel(entry.href) !== undefined,
    );
    expect(external).toEqual([]);
  });
});

describe('guard dos módulos de dados — hrefs da estrutura', () => {
  it('todo href de NAV_ITEMS/START_CTA/FOOTER_GROUPS/FAQ_GROUPS está na allowlist', () => {
    const entries = collectStructureEntries();
    expect(entries.length).toBeGreaterThan(0);
    expect(findViolations(entries)).toEqual([]);
  });

  it('o guard acusa a origem, o rótulo e o destino quando o href está fora da allowlist', () => {
    const violations = findViolations(
      collectNavEntries([{ label: 'Item comprometido', href: 'javascript:alert(1)' }]),
    );

    expect(violations).toHaveLength(1);
    expect(violations[0]).toContain('NAV_ITEMS[0]');
    expect(violations[0]).toContain('Item comprometido');
    expect(violations[0]).toContain('"javascript:alert(1)"');
    expect(violations[0]).toContain(HREF_POLICY_MESSAGE);
  });
});
