import { useEffect } from 'react';
import { X } from 'lucide-react';

export function isValidYoutubeId(id: string): boolean {
  return /^[a-zA-Z0-9_-]{11}$/.test(id);
}

interface Props {
  open: boolean;
  onClose: () => void;
  youtubeId: string;
  title: string;
  sourceLabel?: string;
}

export function MediaLightbox({ open, onClose, youtubeId, title, sourceLabel }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !isValidYoutubeId(youtubeId)) return null;

  const embedUrl = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1`;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-desk-bg)]/80 p-4 backdrop-blur-xs"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Player de vídeo: ${title}`}
        data-testid="media-lightbox"
        className="w-full max-w-4xl overflow-hidden rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] shadow-[var(--shadow-modal)]"
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border-strong)] px-4 py-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-[0.14em] uppercase text-[var(--color-ink-muted)]">
              {sourceLabel ?? 'Videoaula · youtube-nocookie.com'}
            </p>
            <p className="truncate font-display text-base font-semibold text-[var(--color-ink)]">
              {title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar vídeo"
            data-tooltip="Fechar vídeo (Esc)"
            data-tooltip-pos="left"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="aspect-video w-full bg-[var(--color-desk-bg)]">
          <iframe
            src={embedUrl}
            title={title}
            className="h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>
    </div>
  );
}
