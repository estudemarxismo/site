import type { CSSProperties } from 'react';
import type { SectionConcept } from '../../data/sections';

interface Props {
  concepts: readonly SectionConcept[];
  /** Cor de tinta (texto) da categoria. */
  accentVar: string;
  /** Token da categoria (ex.: "economia"), usado no hover. */
  token: string;
}

/**
 * Mini-cadeia conceitual exibida na seção expandida.
 * O grafo orgânico completo (física force-directed) é entregue na Issue #5.
 */
export function ConceptGraph({ concepts, accentVar, token }: Props) {
  return (
    <nav aria-label="Cadeia de conceitos da seção">
      {/* Vertical (setas ↓) abaixo de xl; horizontal (setas →) quando há largura para a cadeia inteira */}
      <ol className="flex flex-col items-stretch gap-1 xl:flex-row xl:items-center xl:gap-2">
        {concepts.map((c, i) => (
          <li key={c.slug} className="flex flex-col items-center gap-1 xl:flex-row xl:gap-2">
            <a
              href={`/mapa-do-conhecimento/?conceito=${c.slug}`}
              data-chip
              className="inline-flex min-h-11 w-full items-center justify-center rounded-sm border border-[color:var(--chip-text)] max-lg:border-[color:color-mix(in_srgb,var(--chip-bg)_45%,transparent)] max-lg:bg-[color:color-mix(in_srgb,var(--chip-bg)_9%,transparent)] px-3 text-center text-[color:var(--chip-text)] xl:w-auto xl:justify-start xl:text-left font-mono text-xs tracking-wide uppercase transition-[background-color,color,transform,box-shadow] duration-[var(--duration-ui)] ease-[var(--ease-swiss-out)] hover:-translate-y-0.5 hover:bg-[color:var(--chip-bg)] hover:border-[color:var(--chip-bg)] hover:text-[color:var(--chip-ink)] hover:shadow-[var(--shadow-card)] focus-visible:bg-[color:var(--chip-bg)] focus-visible:text-[color:var(--chip-ink)]"
              style={
                {
                  '--chip-text': `var(${accentVar})`,
                  '--chip-bg': `var(--cat-${token}-bg)`,
                  '--chip-ink': `var(--cat-${token}-ink)`,
                } as CSSProperties
              }
            >
              {c.label}
            </a>
            {i < concepts.length - 1 && (
              <span
                aria-hidden="true"
                className="text-[var(--color-ink-muted)]"
              >
                <span className="xl:hidden">↓</span>
                <span className="hidden xl:inline">→</span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
