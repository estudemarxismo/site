/**
 * Trava de paridade de schemas site ↔ CMS — Issue site #37 (Fase 5.3).
 *
 * PAR DO CMS (Etapa 0.1): o schema canônico `authorRefSchema` vive no pacote
 * compartilhado `@estudemarxismo/shared` (fonte: `estudemarxismo/schemas`,
 * `src/content-schemas.ts:69`). O site o consome por reexport em
 * `src/lib/content-schemas.ts` (`export * from '@estudemarxismo/shared/content'`).
 *
 * Este teste é a TRAVA contra divergência: ele roda o schema do SITE contra os
 * golden cases compartilhados em `tests/unit/fixtures/author-ref-parity.cases.json`
 * — casos que espelham o comportamento esperado do par CMS. Se alguém reintroduzir
 * uma cópia local divergente (ex.: um `authorRefSchema` sem `.trim()`), o CI quebra.
 *
 * Não há import de código cross-repo: o acoplamento é feito pelos FIXTURES (JSON),
 * não por dependência entre repositórios.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authorRefSchema } from '../../src/lib/content-schemas';
// Import direto do pacote compartilhado apenas para o guard de fonte única.
import { authorRefSchema as sharedAuthorRefSchema } from '@estudemarxismo/shared/content';

interface CasoEsperado {
  sucesso: boolean;
  nome?: string;
  path?: string[];
  code?: string;
  mensagem?: string;
}

interface CasoParidade {
  id: string;
  descricao: string;
  input: { nome: string; slug: string };
  esperado: CasoEsperado;
}

interface Fixtures {
  contrato: string;
  casos: CasoParidade[];
}

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(
  fs.readFileSync(path.join(here, 'fixtures/author-ref-parity.cases.json'), 'utf8'),
) as Fixtures;

describe('paridade authorRefSchema site ↔ CMS (#37)', () => {
  it('carrega os golden cases compartilhados (contrato não vazio)', () => {
    expect(fixtures.contrato).toBe('authorRefSchema');
    expect(fixtures.casos.length).toBeGreaterThan(0);
  });

  it('o site reexporta o MESMO schema do pacote compartilhado (fonte única, sem fork local)', () => {
    // Guard contra reintrodução de cópia local: o site deve ser um reexport puro.
    expect(authorRefSchema).toBe(sharedAuthorRefSchema);
  });

  for (const caso of fixtures.casos) {
    it(`[${caso.id}] ${caso.descricao}`, () => {
      const resultado = authorRefSchema.safeParse(caso.input);

      if (caso.esperado.sucesso) {
        expect(resultado.success, `esperava sucesso para ${caso.id}`).toBe(true);
        if (resultado.success && caso.esperado.nome !== undefined) {
          expect(resultado.data.nome).toBe(caso.esperado.nome);
        }
        return;
      }

      expect(resultado.success, `esperava falha para ${caso.id}`).toBe(false);
      if (!resultado.success) {
        const issues = resultado.error.issues;
        if (caso.esperado.path) {
          expect(
            issues.some((i) => JSON.stringify(i.path) === JSON.stringify(caso.esperado.path)),
            `esperava issue em ${JSON.stringify(caso.esperado.path)}`,
          ).toBe(true);
        }
        if (caso.esperado.code) {
          expect(issues.some((i) => i.code === caso.esperado.code)).toBe(true);
        }
        if (caso.esperado.mensagem) {
          expect(issues.some((i) => i.message === caso.esperado.mensagem)).toBe(true);
        }
      }
    });
  }
});
