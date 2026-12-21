/**
 * Catálogo de apresentação do site — **100% livre de zod**.
 *
 * Este módulo existe para que as ilhas React (`client:*`) e os módulos de runtime
 * do cliente possam consumir rótulos e metadados de apresentação **sem** arrastar
 * o `@estudemarxismo/shared/content` (que reexporta os schemas Zod) para o bundle
 * do navegador. A política de versões (§4) proíbe uma segunda instância de zod:
 * por isso a única instância continua sendo a do Astro, usada apenas no build.
 *
 * Os mapas aqui duplicam constantes pequenas do pacote compartilhado
 * (`CATEGORIAS_PRINCIPAIS`, `LEVEL_LABELS`, `PROFILE_LABELS`). Essa duplicação é
 * intencional e fica travada por um teste de paridade
 * (`tests/unit/catalog-parity.test.ts`) que compara cada cópia com a exportação
 * de `@estudemarxismo/shared/content` — qualquer divergência quebra a suíte.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
import type {
  CategoriaPrincipal,
  NivelLeitura,
  PerfilTrilha,
} from '@estudemarxismo/shared/content';
import { CATEGORY_META_DATA, type CategoryMeta, type CategoryToken } from '../data/category-meta';

/**
 * Reexporta os tipos do contrato de conteúdo de `@estudemarxismo/shared/content`
 * (slug de categoria, níveis de leitura e perfis de trilha) para que ilhas e
 * páginas importem tipos daqui sem carregar zod em tempo de execução.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type { CategoriaPrincipal, NivelLeitura, PerfilTrilha };

/**
 * Reexporta os tipos de apresentação de categoria definidos em
 * `src/data/category-meta.ts` (`CategoryMeta` e `CategoryToken`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type { CategoryMeta, CategoryToken };

/**
 * Espelho local (client-safe) de `CATEGORIAS_PRINCIPAIS` do pacote compartilhado.
 *
 * Lista canônica dos seis slugs de categoria na ordem de exibição do site; existe
 * duplicada aqui para manter o bundle do cliente livre de zod. A paridade com
 * `@estudemarxismo/shared/content` é travada por `tests/unit/catalog-parity.test.ts`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const CATEGORIAS_PRINCIPAIS = [
  'materialismo-historico',
  'economia-politica',
  'filosofia-dialetica',
  'historia-movimentos',
  'teoria-critica',
  'questao-nacional-colonial',
] as const;

/**
 * Espelho local (client-safe) de `LEVEL_LABELS` do pacote compartilhado.
 *
 * Traduz os tokens de `nivel_leitura` (`iniciante` | `intermediario` | `avancado`)
 * no rótulo exibido na interface. Paridade travada por
 * `tests/unit/catalog-parity.test.ts`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const LEVEL_LABELS: Record<NivelLeitura, 'Iniciante' | 'Intermediário' | 'Avançado'> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/**
 * Espelho local (client-safe) de `PROFILE_LABELS` do pacote compartilhado.
 *
 * Traduz os tokens de `perfil` das trilhas (`total-iniciante`, `pouco-tempo`,
 * `intermediario`, `avancado`) no rótulo exibido na interface. Paridade travada
 * por `tests/unit/catalog-parity.test.ts`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const PROFILE_LABELS: Record<PerfilTrilha, string> = {
  'total-iniciante': 'Total iniciante',
  'pouco-tempo': 'Pouco tempo (15 min/dia)',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/**
 * Espelho local (client-safe) de `formatAuthorsList` de `@estudemarxismo/shared/content`.
 *
 * Duplicado para manter este módulo livre de zod (o pacote compartilhado reexporta os
 * schemas); a paridade é travada por `tests/unit/catalog-parity.test.ts`.
 *
 * @param authors Lista de autores com `nome`; cada nome é aparado e vazio é descartado.
 * @returns Nomes unidos por ` e ` no padrão pt-BR (`Ana e Bruno` · `Ana, Bruno e Carla`); string vazia para lista vazia.
 * @example
 * formatAuthorsList([{ nome: 'Karl Marx' }, { nome: 'Friedrich Engels' }]);
 * // 'Karl Marx e Friedrich Engels'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function formatAuthorsList(authors: readonly { nome: string }[]): string {
  const names = authors.map((author) => author.nome.trim()).filter(Boolean);
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} e ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

/**
 * Mapa de metadados das categorias indexado pelo slug canônico.
 *
 * Derivado de `CATEGORY_META_DATA` (arquivo gerado pelo CMS — issue #14). O
 * registro é reconstruído a partir do array para preservar a ordem de exibição
 * e o contrato `Record<CategoriaPrincipal, CategoryMeta>` consumido pelo site;
 * a cobertura exata de `CATEGORIAS_PRINCIPAIS` é travada por
 * `tests/unit/category-meta-data.test.ts` e `tests/unit/catalog-parity.test.ts`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const CATEGORY_META: Record<CategoriaPrincipal, CategoryMeta> = Object.fromEntries(
  CATEGORY_META_DATA.map((meta) => [meta.slug, meta]),
) as Record<CategoriaPrincipal, CategoryMeta>;

/**
 * Faixa histórica usada para agrupar obras na rota `/textos/periodos/`.
 *
 * Os quatro períodos são fixos em `classifyHistoricalPeriod` (1840–1869,
 * 1870–1916, 1917–1945 e 1946–2026); a comparação entre grupos usa `order`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface HistoricalPeriod {
  /** Identificador estável do intervalo, no formato `AAAA-AAAA` (ex.: `1840-1869`). */
  id: string;
  /** Rótulo editorial do período (ex.: `Fundação da Crítica da Economia Política`). */
  label: string;
  /** Intervalo formatado para exibição, com travessão (ex.: `1840–1869`). */
  range: string;
  /** Posição cronológica do período (1 a 4), usada para ordenar os grupos. */
  order: number;
}

/**
 * Classifica um ano civil em um dos quatro períodos históricos do catálogo
 * (1840–1869, 1870–1916, 1917–1945 ou 1946–2026).
 *
 * Limites: `year <= 1869` → `1840-1869`; `<= 1916` → `1870-1916`; `<= 1945` →
 * `1917-1945`; acima disso → `1946-2026`. Os mesmos limites são travados por
 * `tests/unit/catalog-parity.test.ts`.
 *
 * @param year Ano civil da obra (ex.: `1848`).
 * @returns `HistoricalPeriod` com `id`, `label`, `range` e `order` do período.
 * @example
 * classifyHistoricalPeriod(1848).order; // 1
 * classifyHistoricalPeriod(1869).order; // 1
 * classifyHistoricalPeriod(1870).order; // 2
 * classifyHistoricalPeriod(1946).order; // 4
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function classifyHistoricalPeriod(year: number): HistoricalPeriod {
  if (year <= 1869) {
    return {
      id: '1840-1869',
      label: 'Fundação da Crítica da Economia Política',
      range: '1840–1869',
      order: 1,
    };
  }
  if (year <= 1916) {
    return {
      id: '1870-1916',
      label: 'Comuna de Paris, Internacionais e Imperialismo',
      range: '1870–1916',
      order: 2,
    };
  }
  if (year <= 1945) {
    return {
      id: '1917-1945',
      label: 'Revoluções, Hegemonia e Teoria Crítica',
      range: '1917–1945',
      order: 3,
    };
  }
  return {
    id: '1946-2026',
    label: 'Descolonização, Dependência e Debates Contemporâneos',
    range: '1946–2026',
    order: 4,
  };
}
