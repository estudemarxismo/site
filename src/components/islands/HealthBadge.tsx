export interface HealthBadgeProps {
  label: string;
}

export function HealthBadge({ label }: HealthBadgeProps) {
  return (
    <span
      role="status"
      className="inline-flex items-center gap-2 rounded border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-3 py-1 font-mono text-xs text-[var(--color-ink-secondary)]"
    >
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--color-accent)]" />
      {label}
    </span>
  );
}
