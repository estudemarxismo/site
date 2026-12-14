import { useCallback, useEffect, useState } from 'react';
import type { PerfilTrilha } from '../../lib/content-schemas';
import { saveActiveTrack } from '../../lib/study-tracks';

export interface ProfileFilterOption {
  value: 'todos' | PerfilTrilha;
  label: string;
  count: number;
}

interface Props {
  options: readonly ProfileFilterOption[];
  totalCount: number;
}

const VALID_PROFILES = new Set<string>([
  'todos',
  'total-iniciante',
  'pouco-tempo',
  'intermediario',
  'avancado',
]);

export function TracksCatalogFilter({ options, totalCount }: Props) {
  const [selected, setSelected] = useState<'todos' | PerfilTrilha>('todos');
  const [visibleCount, setVisibleCount] = useState(totalCount);

  const applyFilter = useCallback((perfil: 'todos' | PerfilTrilha, updateUrl: boolean) => {
    setSelected(perfil);
    const cards = document.querySelectorAll<HTMLElement>('[data-track-card]');
    let count = 0;
    cards.forEach((card) => {
      const cardPerfil = card.dataset.trackPerfil;
      const show = perfil === 'todos' || cardPerfil === perfil;
      card.hidden = !show;
      if (show) count += 1;
    });
    setVisibleCount(count);

    if (updateUrl && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (perfil === 'todos') {
        url.searchParams.delete('perfil');
      } else {
        url.searchParams.set('perfil', perfil);
      }
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  useEffect(() => {
    // Aplica filtro inicial via ?perfil=... caso presente na URL
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('perfil');
    if (initial && VALID_PROFILES.has(initial) && initial !== 'todos') {
      applyFilter(initial as PerfilTrilha, false);
    }

    // Registra a trilha ativa quando o leitor clica em qualquer etapa de uma trilha
    const onStepClick = (event: Event) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest<HTMLAnchorElement>('a[data-track-owner]');
      const owner = link?.dataset.trackOwner;
      if (owner) {
        saveActiveTrack(owner);
      }
    };

    document.addEventListener('click', onStepClick);
    return () => document.removeEventListener('click', onStepClick);
  }, [applyFilter]);

  return (
    <div
      data-testid="tracks-profile-filter"
      className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--color-border)] pb-4"
    >
      <div
        role="group"
        aria-label="Filtrar trilhas por perfil de estudo"
        className="flex flex-wrap items-center gap-2"
      >
        {options.map((option) => {
          const isActive = selected === option.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isActive}
              data-testid={`filter-profile-${option.value}`}
              onClick={() => applyFilter(option.value, true)}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm border px-3 py-1.5 font-mono text-xs transition-colors duration-[var(--duration-micro)] ${
                isActive
                  ? 'border-[color:var(--color-accent)] bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                  : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[color:var(--color-accent)] hover:text-[var(--color-ink)]'
              }`}
            >
              <span>{option.label}</span>
              <span className={isActive ? '' : 'text-[var(--color-ink-muted)]'}>
                ({option.count})
              </span>
            </button>
          );
        })}
      </div>

      <p role="status" aria-live="polite" className="font-mono text-xs text-[var(--color-ink-muted)]">
        Exibindo {visibleCount} {visibleCount === 1 ? 'trilha' : 'trilhas'}
      </p>
    </div>
  );
}
