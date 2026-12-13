import type { SectionConcept } from '../../data/sections';

interface Props {
  concepts: readonly SectionConcept[];
  /** Cor de tinta (texto) da categoria. */
  accentVar: string;
}

/**
 * Mini-cadeia conceitual exibida na seção expandida.
 * O grafo orgânico completo (física force-directed) é entregue na Issue #5.
 */
export function ConceptGraph({ concepts, accentVar }: Props) {
  return (
    <nav aria-label="Cadeia de conceitos da seção">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
        {concepts.map((c, i) => (
          <li key={c.slug} className="flex items-center gap-2">
            <a
              href={`/mapa-do-conhecimento/?conceito=${c.slug}`}
              className="inline-flex min-h-11 items-center rounded-sm border px-3 font-mono text-xs tracking-wide uppercase transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)]"
              style={{ borderColor: `var(${accentVar})`, color: `var(${accentVar})` }}
            >
              {c.label}
            </a>
            {i < concepts.length - 1 && (
              <span aria-hidden="true" className="text-[var(--color-ink-muted)]">
                →
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
